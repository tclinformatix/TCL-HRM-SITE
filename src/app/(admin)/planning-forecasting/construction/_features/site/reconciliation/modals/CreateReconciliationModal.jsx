'use client'

import { useEffect, useState } from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import InfoAlert from '@/components/ui/InfoAlert'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { materialReconciliationApi, lookupApi, dprApi } from '../../utils/siteApi'
import LookupSelect from '../../../../components/LookupSelect'

const CreateReconciliationModal = ({ show, onHide, companyId, onSaved }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [projectOptions, setProjectOptions] = useState([])

  useEffect(() => {
    if (show) setForm({})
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
        console.error('Failed to load project options in CreateReconciliationModal', err)
      })
  }, [show, companyId])

  const set = (k, v) => setForm((f) => ({
    ...f,
    [k]: v,
  }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.project || !form.issued_qty) {
      showToast('Project and issued qty are required.', 'warning')
      return
    }
    setSubmitting(true)
    try {
      await materialReconciliationApi.create({
        company: companyId,
        project: form.project,
        boq_line: form.boq_line || null,
        item_ref: form.item_ref || '',
        theoretical_qty: form.theoretical_qty ? Number(form.theoretical_qty) : null,
        issued_qty: Number(form.issued_qty),
        consumed_qty: form.consumed_qty ? Number(form.consumed_qty) : null,
        measured_output_qty: form.measured_output_qty ? Number(form.measured_output_qty) : null,
        period_from: form.period_from || null,
        period_to: form.period_to || null,
      })
      showToast('Reconciliation recorded.', 'success')
      onSaved()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to record.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AppModal
      show={show}
      onHide={onHide}
      size="lg"
      title="New Material Reconciliation"
      onSubmit={submit}
      submitLabel="Record"
      submitting={submitting}
    >
      <InfoAlert variant="info" className="mb-3">
        <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
        Wastage qty / % / value compute automatically from theoretical vs consumed.
      </InfoAlert>
      <Row className="g-3">
        <Col md={6}>
          <Form.Label>Project <span className="text-danger">*</span></Form.Label>
          <UniversalSearchableDropdown
            options={projectOptions}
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
        <Col md={6}>
          <Form.Label>Item Ref</Form.Label>
          <Form.Control
            value={form.item_ref || ''}
            onChange={(e) => set('item_ref', e.target.value)}
          />
        </Col>
        <Col md={3}>
          <Form.Label>Theoretical</Form.Label>
          <Form.Control
            type="number"
            step="0.001"
            value={form.theoretical_qty || ''}
            onChange={(e) => set('theoretical_qty', e.target.value)}
          />
        </Col>
        <Col md={3}>
          <Form.Label>Issued <span className="text-danger">*</span></Form.Label>
          <Form.Control
            type="number"
            step="0.001"
            value={form.issued_qty || ''}
            onChange={(e) => set('issued_qty', e.target.value)}
          />
        </Col>
        <Col md={3}>
          <Form.Label>Consumed</Form.Label>
          <Form.Control
            type="number"
            step="0.001"
            value={form.consumed_qty || ''}
            onChange={(e) => set('consumed_qty', e.target.value)}
          />
        </Col>
        <Col md={3}>
          <Form.Label>Measured Output</Form.Label>
          <Form.Control
            type="number"
            step="0.001"
            value={form.measured_output_qty || ''}
            onChange={(e) => set('measured_output_qty', e.target.value)}
          />
        </Col>
      </Row>
    </AppModal>
  )
}

export default CreateReconciliationModal
