'use client'

import { useEffect, useState } from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { productivityNormApi, lookupApi, dprApi } from '../../utils/siteApi'
import LookupSelect from '../../../../components/LookupSelect'

const CreateNormModal = ({ show, onHide, companyId, onSaved }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [projectOptions, setProjectOptions] = useState([])

  useEffect(() => {
    if (show) {
      setForm({
        is_active: true,
        project: '',
      })
    }
  }, [show])

  useEffect(() => {
    if (!show || !companyId) return
    dprApi.getUtils({
      company_id: companyId,
      project: 'true',
    })
      .then((data) => {
        const projData = data?.project || data?.projects || {}
        const projList = projData.results || (Array.isArray(projData) ? projData : [])
        setProjectOptions(
          projList.map((p) => ({
            value: p.project_code,
            label: `${p.project_name} (${p.project_code})`,
          }))
        )
      })
      .catch((err) => {
        console.error('Failed to load project options in CreateNormModal', err)
      })
  }, [show, companyId])

  const set = (k, v) => setForm((f) => ({
    ...f,
    [k]: v,
  }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.crew_definition || !form.expected_output_per_day) {
      showToast('Crew and expected output are required.', 'warning')
      return
    }
    setSubmitting(true)
    try {
      await productivityNormApi.create({
        company: companyId,
        boq_line: form.boq_line || null,
        work_breakdown: form.work_breakdown || null,
        crew_definition: form.crew_definition,
        expected_output_per_day: Number(form.expected_output_per_day),
        unit: form.unit || '',
        is_active: !!form.is_active
      })
      showToast('Norm created.', 'success')
      onSaved()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to create norm.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AppModal
      show={show}
      onHide={onHide}
      size="md"
      title="New Productivity Norm"
      onSubmit={submit}
      submitLabel="Create"
      submitting={submitting}
    >
      <Row className="g-3">
        <Col md={12}>
          <Form.Label>Crew Definition <span className="text-danger">*</span></Form.Label>
          <Form.Control
            value={form.crew_definition || ''}
            onChange={(e) => set('crew_definition', e.target.value)}
            placeholder="e.g. 1 mason + 2 helpers"
          />
        </Col>
        <Col md={6}>
          <Form.Label>Expected Output / Day <span className="text-danger">*</span></Form.Label>
          <Form.Control
            type="number"
            step="0.001"
            value={form.expected_output_per_day || ''}
            onChange={(e) => set('expected_output_per_day', e.target.value)}
          />
        </Col>
        <Col md={6}>
          <Form.Label>Unit</Form.Label>
          <Form.Control
            value={form.unit || ''}
            onChange={(e) => set('unit', e.target.value)}
            placeholder="e.g. m³"
          />
        </Col>
        <Col md={6}>
          <Form.Label>Project (for BOQ)</Form.Label>
          <UniversalSearchableDropdown
            options={[{
              value: '',
              label: '—'
            }, ...(projectOptions || [])]}
            value={form.project || ''}
            onChange={(e) => set('project', e.target.value)}
            placeholder="Select project"
            showIcon={false}
          />
        </Col>
        <Col md={6}>
          <LookupSelect
            label="BOQ Line (optional)"
            fetcher={form.project ? () => lookupApi.boqLines(form.project) : null}
            fetchKey={`boq-${form.project}-${show}`}
            value={form.boq_line}
            onChange={(v) => set('boq_line', v)}
            placeholder="Select BOQ line"
            disabledHint="Select a project first"
          />
        </Col>
        <Col md={12}>
          <Form.Check
            label="Active"
            checked={!!form.is_active}
            onChange={(e) => set('is_active', e.target.checked)}
          />
        </Col>
      </Row>
    </AppModal>
  )
}

export default CreateNormModal
