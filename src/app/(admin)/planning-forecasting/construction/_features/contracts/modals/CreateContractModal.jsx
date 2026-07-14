import React, { useEffect, useState } from 'react'
import { Modal, Row, Col, Form, Button, Spinner } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { contractApi, CONTRACT_TYPES } from '../../../utils/constructionApi'
import { showToast } from '@/utils/toast'

const CreateContractModal = ({
  show,
  onHide,
  projectOptions,
  projectFetcher,
  currencyOptions,
  currencyFetcher,
  costCenterOptions,
  costCenterFetcher,
  staticUtils,
  onSaved,
}) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) {
      setForm({
        contract_type: 'item_rate',
        retention_pct: '',
        mobilization_advance_pct: '',
        advance_recovery_pct: '',
        has_escalation: false,
      })
    }
  }, [show])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const num = (v) => (v === '' || v == null ? null : Number(v))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.project || !form.title || !form.contract_value) {
      showToast('Project, title and value are required.', 'warning')
      return
    }
    setSubmitting(true)
    try {
      const created = await contractApi.create({
        project: form.project,
        title: form.title,
        client_name: form.client_name || '',
        client_ref: form.client_ref || '',
        contract_type: form.contract_type,
        contract_value: Number(form.contract_value),
        cost_center: form.cost_center || null,
        currency: form.currency || null,
        retention_pct: num(form.retention_pct),
        retention_cap_pct: num(form.retention_cap_pct),
        mobilization_advance_pct: num(form.mobilization_advance_pct),
        advance_recovery_pct: num(form.advance_recovery_pct),
        has_escalation: !!form.has_escalation,
        escalation_formula: form.escalation_formula || '',
        defect_liability_days: num(form.defect_liability_days),
        start_date: form.start_date || null,
        completion_date: form.completion_date || null,
      })
      showToast('Contract created.', 'success')
      onSaved((created?.data || created)?.id)
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to create contract.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const typeOptions = Object.keys(staticUtils.contract_typer_choice).length > 0
    ? Object.entries(staticUtils.contract_typer_choice)
    : CONTRACT_TYPES.map((t) => [t, t.replace(/_/g, ' ')])

  return (
    <Modal show={show} onHide={onHide} centered size="lg" backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">New Contract</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={6}>
              <Form.Label>Project <span className="text-danger">*</span></Form.Label>
              <UniversalSearchableDropdown
                options={projectOptions}
                fetchOptions={projectFetcher}
                value={form.project || ''}
                onChange={(e) => set('project', e.target.value)}
                placeholder="Select project"
                showIcon={false}
                valueKey="value"
                labelKey="label"
              />
            </Col>
            <Col md={6}>
              <Form.Label>Title <span className="text-danger">*</span></Form.Label>
              <Form.Control value={form.title || ''} onChange={(e) => set('title', e.target.value)} />
            </Col>
            <Col md={6}>
              <Form.Label>Client Name</Form.Label>
              <Form.Control value={form.client_name || ''} onChange={(e) => set('client_name', e.target.value)} />
            </Col>
            <Col md={6}>
              <Form.Label>Client Ref</Form.Label>
              <Form.Control value={form.client_ref || ''} onChange={(e) => set('client_ref', e.target.value)} />
            </Col>
            <Col md={4}>
              <Form.Label>Contract Type</Form.Label>
              <Form.Select value={form.contract_type} onChange={(e) => set('contract_type', e.target.value)}>
                {typeOptions.map(([k, label]) => (
                  <option key={k} value={k}>{label}</option>
                ))}
              </Form.Select>
            </Col>
            <Col md={4}>
              <Form.Label>Contract Value <span className="text-danger">*</span></Form.Label>
              <Form.Control type="number" step="0.001" value={form.contract_value || ''} onChange={(e) => set('contract_value', e.target.value)} />
            </Col>
            <Col md={4}>
              <Form.Label>Currency</Form.Label>
              <UniversalSearchableDropdown
                options={currencyOptions}
                fetchOptions={currencyFetcher}
                value={form.currency || ''}
                onChange={(e) => set('currency', e.target.value)}
                placeholder="Select currency"
                showIcon={false}
                valueKey="value"
                labelKey="label"
              />
            </Col>
            <Col md={6}>
              <Form.Label>Cost Center (GL tag)</Form.Label>
              <UniversalSearchableDropdown
                options={costCenterOptions}
                fetchOptions={costCenterFetcher}
                value={form.cost_center || ''}
                onChange={(e) => set('cost_center', e.target.value)}
                placeholder="Select cost center"
                showIcon={false}
                valueKey="value"
                labelKey="label"
              />
            </Col>
            <Col md={3}>
              <Form.Label>Retention %</Form.Label>
              <Form.Control type="number" step="0.01" value={form.retention_pct} onChange={(e) => set('retention_pct', e.target.value)} />
            </Col>
            <Col md={3}>
              <Form.Label>Retention Cap %</Form.Label>
              <Form.Control type="number" step="0.01" value={form.retention_cap_pct || ''} onChange={(e) => set('retention_cap_pct', e.target.value)} />
            </Col>
            <Col md={3}>
              <Form.Label>Advance %</Form.Label>
              <Form.Control type="number" step="0.01" value={form.mobilization_advance_pct} onChange={(e) => set('mobilization_advance_pct', e.target.value)} />
            </Col>
            <Col md={3}>
              <Form.Label>Advance Recovery %</Form.Label>
              <Form.Control type="number" step="0.01" value={form.advance_recovery_pct} onChange={(e) => set('advance_recovery_pct', e.target.value)} />
            </Col>
            <Col md={4}>
              <Form.Label>Start Date</Form.Label>
              <Form.Control type="date" value={form.start_date || ''} onChange={(e) => set('start_date', e.target.value)} />
            </Col>
            <Col md={4}>
              <Form.Label>Completion Date</Form.Label>
              <Form.Control type="date" value={form.completion_date || ''} onChange={(e) => set('completion_date', e.target.value)} />
            </Col>
            <Col md={4}>
              <Form.Label>DLP (days)</Form.Label>
              <Form.Control type="number" value={form.defect_liability_days || ''} onChange={(e) => set('defect_liability_days', e.target.value)} />
            </Col>
            <Col md={12}>
              <Form.Check label="Has price escalation" checked={!!form.has_escalation} onChange={(e) => set('has_escalation', e.target.checked)} />
            </Col>
            {form.has_escalation && (
              <Col md={12}>
                <Form.Label>Escalation Formula</Form.Label>
                <Form.Control value={form.escalation_formula || ''} onChange={(e) => set('escalation_formula', e.target.value)} placeholder="e.g. 0.4*(M1/M0)+0.6" />
              </Col>
            )}
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? <><Spinner size="sm" className="me-2" />Saving…</> : 'Create'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default CreateContractModal
