'use client'

import { useEffect, useState } from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast, useWorkspaceScope } from '@/core'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'
import { productivityNormApi } from '../../utils/siteApi'

const NormsModal = ({ show, onHide, companyId: propCompanyId, record, onSaved }) => {
  const { companyId: scopeCompanyId } = useWorkspaceScope()
  const companyId = propCompanyId || scopeCompanyId || ''
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const isEdit = !!record

  const {
    options,
    fetchers,
    hasMoreMap,
    nextUrlMap,
  } = useDependencyDropdowns(productivityNormApi.getUtils, {
    company: {
      value: show ? (companyId || record?.company || '') : '',
      queryParamKey: 'company_id',
    },
    project: {
      dependsOn: 'company',
      value: form.project || '',
      queryParamKey: 'project_code',
      apiKey: 'project',
      responseKey: 'projects',
      valueKey: 'project_code',
      labelKey: (item) => `${item.project_name} (${item.project_code})`,
    },
    boq_line: {
      dependsOn: 'project',
      value: form.boq_line || '',
      apiKey: 'boq_line',
      responseKey: 'boq_line',
      valueKey: 'id',
      labelKey: (item) => `${item.code} - ${item.item_name}`,
    },
    work_breakdown: {
      dependsOn: 'project',
      value: form.work_breakdown || '',
      apiKey: 'work_breakdown',
      responseKey: 'work_breakdown',
      valueKey: 'id',
      labelKey: (item) => item.name || `#${item.id}`,
    },
    uom: {
      dependsOn: 'company',
      value: form.unit || '',
      apiKey: 'uom',
      responseKey: 'uom',
      valueKey: 'id',
      labelKey: (item) => `${item.name} (${item.symbol})`,
    },
  }, {
    syncUrl: false,
  })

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
          <Form.Label>Unit (UOM)</Form.Label>
          <UniversalSearchableDropdown
            options={options.uom || []}
            fetchOptions={fetchers.uom}
            hasMore={hasMoreMap.uom}
            nextUrl={nextUrlMap.uom}
            value={form.unit || ''}
            onChange={(e) => set('unit', e.target.value)}
            placeholder="Search and select unit..."
            showIcon={false}
            valueKey="value"
            labelKey="label"
          />
        </Col>

        <Col md={12}>
          <div className="border-top my-2" />
          <h6 className="fw-semibold text-muted mb-3" style={{ fontSize: '0.78rem', letterSpacing: '0.03em' }}>
            LINK TO PROJECT / BOQ / WBS (OPTIONAL)
          </h6>
        </Col>

        <Col md={4}>
          <Form.Label>Project</Form.Label>
          <UniversalSearchableDropdown
            options={options.project || []}
            fetchOptions={fetchers.project}
            hasMore={hasMoreMap.project}
            nextUrl={nextUrlMap.project}
            value={form.project || ''}
            onChange={(e) => set('project', e.target.value)}
            placeholder="Search and select project..."
            showIcon={false}
            valueKey="value"
            labelKey="label"
            disabled={isEdit}
          />
        </Col>

        <Col md={4}>
          <Form.Label>BOQ Line</Form.Label>
          <UniversalSearchableDropdown
            options={options.boq_line || []}
            fetchOptions={fetchers.boq_line}
            hasMore={hasMoreMap.boq_line}
            nextUrl={nextUrlMap.boq_line}
            value={form.boq_line || ''}
            onChange={(e) => set('boq_line', e.target.value)}
            placeholder={form.project ? "Search and select BOQ line..." : "Select project first"}
            showIcon={false}
            valueKey="value"
            labelKey="label"
            disabled={!form.project}
          />
        </Col>

        <Col md={4}>
          <Form.Label>Work Breakdown (WBS)</Form.Label>
          <UniversalSearchableDropdown
            options={options.work_breakdown || []}
            fetchOptions={fetchers.work_breakdown}
            hasMore={hasMoreMap.work_breakdown}
            nextUrl={nextUrlMap.work_breakdown}
            value={form.work_breakdown || ''}
            onChange={(e) => set('work_breakdown', e.target.value)}
            placeholder={form.project ? "Search and select WBS..." : "Select project first"}
            showIcon={false}
            valueKey="value"
            labelKey="label"
            disabled={!form.project}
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
