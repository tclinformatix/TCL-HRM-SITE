'use client'

import { useEffect, useState } from 'react'
import { Modal, Form, Row, Col, Button, Spinner } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import { ceilTo3Decimals } from '@/utils/numberFormatter'
import { lineApi, versionApi } from '../utils/budgetApi'

const COST_NATURE = [{ value: 'capex', label: 'CAPEX' }, { value: 'opex', label: 'OPEX' }]
const COST_TYPE = [
  { value: 'labor', label: 'Labor' }, { value: 'equipment', label: 'Equipment' }, { value: 'procurement', label: 'Procurement' },
  { value: 'subcontract', label: 'Subcontract' }, { value: 'operational', label: 'Operational' }, { value: 'overhead', label: 'Overhead' }, { value: 'other', label: 'Other' },
]

export default function LineModal({ show, onHide, versionId, record, categoryOptions, companyId, onSuccess }) {
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const {
    cost_center = [],
    departments = [],
  } = useModuleUtils(
    versionApi.utils,
    {
      companies: { default: [], deps: [companyId] },
      cost_center: { default: [], deps: [companyId] },
      departments: { default: [], deps: [companyId] },
    },
    { companyId, skipMount: true }
  )

  const costCenterOptions = useOpt(cost_center, 'id', 'cost_center_name')
  const departmentOptions = useOpt(departments, 'employee_department_id', 'employee_department_name')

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
      unit: record?.unit || '',
      unit_rate: record?.unit_rate ?? '',
    })
  }, [show, record])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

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
        <Modal.Title className="fs-16 fw-semibold text-primary">{isEdit ? 'Edit Budget Line' : 'Add Budget Line'}</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={12}>
              <Form.Label>Description <span className="text-danger">*</span></Form.Label>
              <Form.Control value={form.description} onChange={(e) => set('description', e.target.value)} autoFocus />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown options={categoryOptions} value={form.category} label="Category" onChange={(e) => set('category', e.target.value)} placeholder="Optional" showIcon={false} />
            </Col>
            <Col md={3}>
              <UniversalSearchableDropdown options={COST_NATURE} value={form.cost_nature} label="Cost Nature" onChange={(e) => set('cost_nature', e.target.value)} showIcon={false} hidePlaceholderOption />
            </Col>
            <Col md={3}>
              <UniversalSearchableDropdown options={COST_TYPE} value={form.cost_type} label="Cost Type" onChange={(e) => set('cost_type', e.target.value)} showIcon={false} hidePlaceholderOption />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown options={costCenterOptions} value={form.cost_center} label="Cost Center" onChange={(e) => set('cost_center', e.target.value)} placeholder="Optional" showIcon={false} />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown options={departmentOptions} value={form.department_ref} label="Department" onChange={(e) => set('department_ref', e.target.value)} placeholder="Optional" showIcon={false} />
            </Col>
            <Col md={4}>
              <Form.Label>Quantity</Form.Label>
              <Form.Control type="number" value={form.quantity} onChange={(e) => set('quantity', e.target.value)} />
            </Col>
            <Col md={4}>
              <Form.Label>Unit</Form.Label>
              <Form.Control value={form.unit} onChange={(e) => set('unit', e.target.value)} placeholder="e.g. m³, hrs" />
            </Col>
            <Col md={4}>
              <Form.Label>Unit Rate</Form.Label>
              <Form.Control type="number" value={form.unit_rate} onChange={(e) => set('unit_rate', e.target.value)} />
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
