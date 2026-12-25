'use client'

import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Col, Row } from 'react-bootstrap'
import {
  CrudModal,
  RHFDropdown,
  RHFNumberInput,
  RHFSwitch,
  RHFTextInput,
  handleFormError,
  showToast,
  useWorkspaceScope,
  zodResolver,
} from '@/core'
import { productivityNormApi } from '../../utils/siteApi'

const optionalStr = z.union([z.string(), z.number()]).optional().default('')

const normSchema = z.object({
  crew_definition: z.string().trim().min(1, 'Crew definition is required.'),
  expected_output_per_day: optionalStr,
  unit: optionalStr,
  project: optionalStr,
  boq_line: optionalStr,
  work_breakdown: optionalStr,
  is_active: z.boolean().default(true),
})

const idStr = (val) => (val != null && val !== '' ? String(val) : '')

const buildDefaults = (record, isEdit) =>
  isEdit && record
    ? {
        project: idStr(record.project_code || record.project),
        boq_line: idStr(record.boq_line),
        work_breakdown: idStr(record.work_breakdown),
        crew_definition: record.crew_definition || '',
        expected_output_per_day:
          record.expected_output_per_day != null ? Number(record.expected_output_per_day).toString() : '',
        unit: idStr(record.unit),
        is_active: record.is_active !== false,
      }
    : {
        project: '',
        boq_line: '',
        work_breakdown: '',
        crew_definition: '',
        expected_output_per_day: '',
        unit: '',
        is_active: true,
      }

const NormsModal = ({ show, onHide, companyId: propCompanyId, record, onSaved }) => {
  const { companyId: scopeCompanyId } = useWorkspaceScope()
  const companyId = propCompanyId || scopeCompanyId || ''
  const [submitting, setSubmitting] = useState(false)

  const isEdit = !!record
  const modalCompanyId = show ? (companyId || record?.company || '') : ''

  const form = useForm({
    resolver: zodResolver(normSchema),
    defaultValues: buildDefaults(null, false),
  })

  const { reset, watch } = form
  const projectValue = watch('project') || ''

  useEffect(() => {
    if (show) {
      reset(buildDefaults(record, isEdit))
    }
  }, [show, record, isEdit, reset])

  const submit = async (values) => {
    setSubmitting(true)
    try {
      const payload = {
        company: companyId || record?.company,
        crew_definition: values.crew_definition,
        expected_output_per_day: values.expected_output_per_day
          ? Number(values.expected_output_per_day).toFixed(3)
          : '0.000',
        work_breakdown: values.work_breakdown || null,
        boq_line: values.boq_line || null,
        unit: values.unit || null,
        is_active: !!values.is_active,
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
      handleFormError(err, form, {
        fallbackMessage: `Failed to ${isEdit ? 'update' : 'create'} productivity norm.`,
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      size="lg"
      form={form}
      title={isEdit ? 'Edit Productivity Norm' : 'New Productivity Norm'}
      onSubmit={submit}
      submitLabel={isEdit ? 'Save Changes' : 'Create'}
      submitting={submitting}
    >
      <Row className="g-3">
        <Col md={12}>
          <RHFTextInput
            name="crew_definition"
            label="Crew Definition"
            placeholder="e.g. 1 mason + 2 helpers"
            required
          />
        </Col>

        <Col md={6}>
          <RHFNumberInput
            name="expected_output_per_day"
            label="Expected Output / Day"
            step="0.001"
            min={0}
            placeholder="0.000"
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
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
            placeholder="Search and select unit..."
          />
        </Col>

        <Col md={12}>
          <div className="border-top my-2" />
          <h6 className="fw-semibold text-muted mb-3" style={{ fontSize: '0.78rem', letterSpacing: '0.03em' }}>
            LINK TO PROJECT / BOQ / WBS (OPTIONAL)
          </h6>
        </Col>

        <Col md={4}>
          <RHFDropdown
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
            placeholder="Search and select project..."
            resetFieldsOnChange={['boq_line', 'work_breakdown']}
            disabled={isEdit}
          />
        </Col>

        <Col md={4}>
          <RHFDropdown
            name="boq_line"
            type="construction_norm_boq_line"
            label="BOQ Line"
            utilsApi={productivityNormApi.getUtils}
            companyId={modalCompanyId}
            requiresCompany
            apiKey="boq_line"
            responseKey="boq_line"
            dependencies={{ project_code: projectValue }}
            requiredDependencies={['project_code']}
            valueKey="id"
            labelKey={(item) => `${item.code} - ${item.item_name}`}
            placeholder="Search and select BOQ line..."
            disabledPlaceholder="Select project first"
          />
        </Col>

        <Col md={4}>
          <RHFDropdown
            name="work_breakdown"
            type="construction_norm_wbs"
            label="Work Breakdown (WBS)"
            utilsApi={productivityNormApi.getUtils}
            companyId={modalCompanyId}
            requiresCompany
            apiKey="work_breakdown"
            responseKey="work_breakdown"
            dependencies={{ project_code: projectValue }}
            requiredDependencies={['project_code']}
            valueKey="id"
            labelKey={(item) => item.name || `#${item.id}`}
            placeholder="Search and select WBS..."
            disabledPlaceholder="Select project first"
          />
        </Col>

        <Col md={12}>
          <RHFSwitch name="is_active" label="Active status" />
        </Col>
      </Row>
    </CrudModal>
  )
}

export default NormsModal
