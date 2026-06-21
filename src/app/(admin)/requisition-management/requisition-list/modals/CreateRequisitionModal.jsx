'use client'

import { useEffect, useState } from 'react'
import { Alert, Col, Form, Modal, Row, Spinner } from 'react-bootstrap'
import AppButton from '@/components/AppButton'
import { PRIORITY_OPTIONS } from '../utils/helper'
import { requisitionApi } from '../utils/requisitionApi'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'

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

// ── Searchable select helper ────────────────────────────────────────────────
const SearchableSelect = ({ label, required, value, onChange, options, loading, placeholder, disabled, searchKey = 'label' }) => {
  const [search, setSearch] = useState('')
  const filtered = search.trim() ? options.filter((o) => o.label?.toLowerCase().includes(search.toLowerCase())) : options

  return (
    <Form.Group>
      <Form.Label className="fw-medium small">
        {label} {required && <span className="text-danger">*</span>}
      </Form.Label>
      <Form.Control
        type="text"
        placeholder={`Search ${label.toLowerCase()}…`}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        disabled={loading || disabled}
        className="mb-1"
        style={{ fontSize: '0.83rem' }}
      />
      <Form.Select
        value={value}
        onChange={(e) => {
          onChange(e.target.value)
          setSearch('')
        }}
        required={required}
        disabled={loading || disabled}
        size={Math.min(filtered.length + 1, 5)}
        style={{ fontSize: '0.83rem' }}>
        <option value="">{loading ? 'Loading…' : placeholder || `Select ${label.toLowerCase()}…`}</option>
        {filtered.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </Form.Select>
    </Form.Group>
  )
}

// ── Component ───────────────────────────────────────────────────────────────
const CreateRequisitionModal = ({ show, onHide, companyId, onCreated }) => {
  const [form, setForm] = useState(EMPTY_FORM)
  const [projects, setProjects] = useState([])
  const [costCenters, setCostCenters] = useState([])
  const [warehouses, setWarehouses] = useState([])
  const [employees, setEmployees] = useState([])
  const [loadingBase, setLoadingBase] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const set = (key, val) => setForm((f) => ({ ...f, [key]: val }))

  // ── Load base dropdowns when modal opens ──────────────────────────────────
  useEffect(() => {
    if (!show) return
    setForm(EMPTY_FORM)
    setError('')
    setCostCenters([])

    let cancelled = false
    const load = async () => {
      setLoadingBase(true)
      try {
        const utilsData = await requisitionApi.getManagementUtils(companyId)
        if (cancelled) return

        const projs = utilsData.projects || []
        const whs = utilsData.warehouse || []
        const emps = utilsData.employees || []
        const ccs = utilsData.cost_center || []

        setProjects(
          projs.map((p) => ({
            value: p.project_code,
            label: p.project_name + (p.short_name ? ` (${p.short_name})` : ''),
            id: p.project_code,
          })),
        )
        setWarehouses(
          whs.map((w) => ({
            value: w.id,
            label: `${w.name} (${w.code})`,
          })),
        )
        setEmployees(
          emps.map((e) => ({
            value: e.employee_id,
            label: e.employee_full_name + (e.employee_designation_title ? ` — ${e.employee_designation_title}` : ''),
          })),
        )
        setCostCenters(
          ccs.map((c) => ({
            value: c.id,
            label: c.cost_center_name + (c.short_name ? ` (${c.short_name})` : ''),
          })),
        )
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

  // ── Cascade: reload warehouses and cost centers when project changes ─────
  useEffect(() => {
    if (!show) return
    if (!form.project) {
      setWarehouses([])
      setCostCenters([])
      return
    }
    let cancelled = false
    const reloadDependentData = async () => {
      try {
        const utilsData = await requisitionApi.getManagementUtils(companyId, null, form.project)
        if (cancelled) return

        const whs = utilsData.warehouse || []
        const ccs = utilsData.cost_center || []

        setWarehouses(
          whs.map((w) => ({
            value: w.id,
            label: `${w.name} (${w.code})`,
          })),
        )
        setCostCenters(
          ccs.map((c) => ({
            value: c.id,
            label: c.cost_center_name + (c.short_name ? ` (${c.short_name})` : ''),
          })),
        )
      } catch {
        // silent
      }
    }
    reloadDependentData()
    return () => {
      cancelled = true
    }
  }, [form.project, companyId, show])

  // ── Submit ────────────────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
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
      onCreated(created.id || created.requisition?.id)
    } catch (err) {
      setError(err.message || 'Failed to create requisition.')
    } finally {
      setSubmitting(false)
    }
  }

  const disabled = loadingBase || submitting

  return (
    <Modal show={show} onHide={onHide} size="lg" backdrop="static" scrollable>
      <Modal.Header closeButton>
        <Modal.Title className="fs-6">Create New Requisition</Modal.Title>
      </Modal.Header>

      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          {error && (
            <Alert variant="danger" className="py-2 mb-3">
              {error}
            </Alert>
          )}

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
              <UniversalSearchableDropdown
                label="Cost Center"
                value={form.cost_center}
                onChange={(e) => set('cost_center', e.target.value)}
                options={costCenters}
                loading={loadingBase}
                placeholder="Select cost center…"
                disabled={disabled}
                showIcon={false}
              />
            </Col>

            {/* From Store */}
            <Col md={6}>
              <UniversalSearchableDropdown
                label="From Store"
                required
                value={form.from_store}
                onChange={(e) => set('from_store', e.target.value)}
                options={warehouses}
                loading={loadingBase}
                placeholder="Select store…"
                disabled={disabled}
                showIcon={false}
              />
            </Col>

            {/* To Store */}
            <Col md={6}>
              <UniversalSearchableDropdown
                label="To Store"
                required
                value={form.to_store}
                onChange={(e) => set('to_store', e.target.value)}
                options={warehouses}
                loading={loadingBase}
                placeholder="Select store…"
                disabled={disabled}
                showIcon={false}
              />
            </Col>

            {/* Priority */}
            <Col md={6}>
              <Form.Group>
                <Form.Label className="fw-medium small">
                  Priority <span className="text-danger">*</span>
                </Form.Label>
                <Form.Select value={form.priority} onChange={(e) => set('priority', e.target.value)} required disabled={disabled}>
                  {PRIORITY_OPTIONS.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>

            {/* Requested By */}
            <Col md={6}>
              <UniversalSearchableDropdown
                label="Requested By"
                required
                value={form.requested_by}
                onChange={(e) => set('requested_by', e.target.value)}
                options={employees}
                loading={loadingBase}
                placeholder="Select employee…"
                disabled={disabled}
                showIcon={false}
              />
            </Col>

            {/* Required By Date */}
            <Col md={6}>
              <Form.Group>
                <Form.Label className="fw-medium small">Required By Date</Form.Label>
                <Form.Control
                  type="date"
                  value={form.required_by_date}
                  onChange={(e) => set('required_by_date', e.target.value)}
                  disabled={disabled}
                />
              </Form.Group>
            </Col>

            {/* Expected Delivery Date */}
            <Col md={6}>
              <Form.Group>
                <Form.Label className="fw-medium small">Expected Delivery Date</Form.Label>
                <Form.Control
                  type="date"
                  value={form.expected_delivery_date}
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
