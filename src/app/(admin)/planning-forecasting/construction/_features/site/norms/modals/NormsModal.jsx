'use client'

import { useEffect, useState } from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import { AppModal, GlobalDropdown, readEventValue, showToast, useWorkspaceScope } from '@/core'
import { productivityNormApi } from '../../utils/siteApi'

const NormsModal = ({ show, onHide, companyId: propCompanyId, record, onSaved }) => {
  const { companyId: scopeCompanyId } = useWorkspaceScope()
  const companyId = propCompanyId || scopeCompanyId || ''
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const isEdit = !!record
  const modalCompanyId = show ? (companyId || record?.company || '') : ''

  useEffect(() => {
    if (show) {
      if (isEdit) {
        setForm({
          project: record.project_code || record.project || '',
          boq_line: record.boq_line || '',
          work_breakdown: record.work_breakdown || '',
          crew_definition: record.crew_definition || '',
          expected_output_per_day: record.expected_output_per_day != null ? Number(record.expected_output_per_day).toString() : '',
          unit: record.unit || '',
          is_active: record.is_active !== false,
        })
      } else {
        setForm({
          project: '',
          boq_line: '',
          work_breakdown: '',
          crew_definition: '',
          expected_output_per_day: '',
          unit: '',
          is_active: true,
        })
      }
    }
  }, [show, record, isEdit])

  const set = (k, v) => setForm((f) => {
    const updated = {
      ...f,
      [k]: v,
    }
    // If project changes, reset dependent fields
    if (k === 'project') {
      updated.boq_line = ''
      updated.work_breakdown = ''
    }
    return updated
  })

  const submit = async (e) => {
    e.preventDefault()
    if (!form.crew_definition) {
      showToast('Crew definition is required.', 'warning')
      return
    }
    setSubmitting(true)
    try {
      const payload = {
        company: companyId || record?.company,
        crew_definition: form.crew_definition,
        expected_output_per_day: form.expected_output_per_day ? Number(form.expected_output_per_day).toFixed(3) : '0.000',
        work_breakdown: form.work_breakdown || null,
        boq_line: form.boq_line || null,
        unit: form.unit || null,
        is_active: !!form.is_active,
      }

      if (isEdit) {
        await productivityNormApi.update(record.id, payload)
        showToast('Productivity norm updated successfully.', 'success')
      } else {
        await productivityNormApi.create(payload)
        showToast('Productivity norm created successfully.', 'success')
      }

      onSaved()
      onHide()
    } catch (err) {
      showToast(err.message || `Failed to ${isEdit ? 'update' : 'create'} productivity norm.`, 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AppModal
      show={show}
      onHide={onHide}
      size="lg"
      title={isEdit ? 'Edit Productivity Norm' : 'New Productivity Norm'}
      onSubmit={submit}
      submitLabel={isEdit ? 'Save Changes' : 'Create'}
      submitting={submitting}
    >
      <Row className="g-3">
        <Col md={12}>
          <Form.Label>Crew Definition <span className="text-danger">*</span></Form.Label>
          <Form.Control
            value={form.crew_definition || ''}
            onChange={(e) => set('crew_definition', e.target.value)}
            placeholder="e.g. 1 mason + 2 helpers"
            required
          />
        </Col>

        <Col md={6}>
          <Form.Label>Expected Output / Day</Form.Label>
          <Form.Control
            type="number"
            step="0.001"
            min="0"
            value={form.expected_output_per_day || ''}
            onChange={(e) => set('expected_output_per_day', e.target.value)}
            placeholder="0.000"
          />
        </Col>

        <Col md={6}>
          <GlobalDropdown
            name="unit"
            type="construction_norm_uom"
            label="Unit (UOM)"
            utilsApi={productivityNormApi.getUtils}
            companyId={modalCompanyId}
            requiresCompany
            apiKey="uom"
            responseKey="uom"
            valueKey="id"
            labelKey={(item) => `${item.name} (${item.symbol})`}
            value={form.unit || ''}
            onChange={(val) => set('unit', readEventValue(val))}
            placeholder="Search and select unit..."
            showIcon={false}
          />
        </Col>

        <Col md={12}>
          <div className="border-top my-2" />
          <h6 className="fw-semibold text-muted mb-3" style={{ fontSize: '0.78rem', letterSpacing: '0.03em' }}>
            LINK TO PROJECT / BOQ / WBS (OPTIONAL)
          </h6>
        </Col>

        <Col md={4}>
          <GlobalDropdown
            name="project"
            type="construction_norm_project"
            label="Project"
            utilsApi={productivityNormApi.getUtils}
            companyId={modalCompanyId}
            requiresCompany
            apiKey="project"
            responseKey="projects"
            valueKey="project_code"
            labelKey={(item) => `${item.project_name} (${item.project_code})`}
            value={form.project || ''}
            onChange={(val) => set('project', readEventValue(val))}
            placeholder="Search and select project..."
            showIcon={false}
            disabled={isEdit}
          />
        </Col>

        <Col md={4}>
          <GlobalDropdown
            name="boq_line"
            type="construction_norm_boq_line"
            label="BOQ Line"
            utilsApi={productivityNormApi.getUtils}
            companyId={modalCompanyId}
            requiresCompany
            apiKey="boq_line"
            responseKey="boq_line"
            dependencies={{ project_code: form.project || '' }}
            requiredDependencies={['project_code']}
            valueKey="id"
            labelKey={(item) => `${item.code} - ${item.item_name}`}
            value={form.boq_line || ''}
            onChange={(val) => set('boq_line', readEventValue(val))}
            placeholder="Search and select BOQ line..."
            disabledPlaceholder="Select project first"
            showIcon={false}
          />
        </Col>

        <Col md={4}>
          <GlobalDropdown
            name="work_breakdown"
            type="construction_norm_wbs"
            label="Work Breakdown (WBS)"
            utilsApi={productivityNormApi.getUtils}
            companyId={modalCompanyId}
            requiresCompany
            apiKey="work_breakdown"
            responseKey="work_breakdown"
            dependencies={{ project_code: form.project || '' }}
            requiredDependencies={['project_code']}
            valueKey="id"
            labelKey={(item) => item.name || `#${item.id}`}
            value={form.work_breakdown || ''}
            onChange={(val) => set('work_breakdown', readEventValue(val))}
            placeholder="Search and select WBS..."
            disabledPlaceholder="Select project first"
            showIcon={false}
          />
        </Col>

        <Col md={12}>
          <Form.Check
            type="switch"
            id="is-active-switch"
            label="Active status"
            checked={!!form.is_active}
            onChange={(e) => set('is_active', e.target.checked)}
          />
        </Col>
      </Row>
    </AppModal>
  )
}

export default NormsModal
