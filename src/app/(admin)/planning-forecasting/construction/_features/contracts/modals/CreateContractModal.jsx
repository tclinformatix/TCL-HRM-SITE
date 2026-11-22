
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import React, { useEffect, useState } from 'react'
import { Modal, Row, Col, Form } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import ModalFooter from '@/components/ui/ModalFooter'
import { contractApi } from '../../../utils/constructionApi'
import { showToast } from '@/utils/toast'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'
import { ceilTo3Decimals } from '@/utils/numberFormatter'
import CustomerPicker from '@/components/form/CustomerPicker'

const CreateContractModal = ({
  show,
  onHide,
  companyId,
  onSaved,
}) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const {
    options,
    fetchers,
  } = useDependencyDropdowns(contractApi.getUtils, {
    company: {
      value: form.company || '',
      queryParamKey: 'company_id',
    },
    project: {
      value: form.project || '',
      dependsOn: 'company',
      apiKey: 'project',
      queryParamKey: 'project_code',
      responseKey: 'projects',
      searchParam: 'project_search',
      pageParam: 'projects_page',
      label: 'Project',
      valueKey: 'project_code',
      labelKey: (item) => `${item.project_name} (${item.project_code})`,
    },
    currency: {
      value: form.currency || '',
      dependsOn: 'company',
      apiKey: 'currency',
      queryParamKey: 'currency_id',
      responseKey: 'currency',
      searchParam: 'currency_search',
      pageParam: 'currency_page',
      label: 'Currency',
      valueKey: 'id',
      labelKey: 'name',
    },
    cost_center: {
      value: form.cost_center || '',
      dependsOn: 'company',
      apiKey: 'cost_center',
      queryParamKey: 'cost_center_id',
      responseKey: 'cost_center',
      searchParam: 'cost_center_search',
      pageParam: 'cost_center_page',
      label: 'Cost Center',
      valueKey: 'id',
      labelKey: 'cost_center_name',
    },
    contract_type: {
      apiKey: 'static',
      responseKey: 'contract_typer_choice',
      queryParamKey: 'contract_type',
      label: 'Contract Type',
      valueKey: 'id',
      labelKey: 'name',
    },
  }, {
    syncUrl: false,
  })

  useEffect(() => {
    if (show) {
      setForm({
        company: companyId || '',
        contract_type: '',
        retention_pct: '',
        retention_cap_pct: '',
        mobilization_advance_pct: '',
        advance_recovery_pct: '',
        has_escalation: false,
      })
    } else {
      setForm((f) => ({
        ...f,
        company: '',
      }))
    }
  }, [show, companyId])

  const set = (k, v) => setForm((f) => ({
    ...f,
    [k]: v,
  }))
  const num = (v) => (v === '' || v == null ? null : Number(v))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.project || !form.title || !form.contract_value) {
      showToast('Project, title and value are required.', 'warning')
      return
    }
    setSubmitting(true)

    let escalationFormula = null
    if (form.has_escalation && form.escalation_formula) {
      try {
        escalationFormula = JSON.parse(form.escalation_formula)
      } catch {
        escalationFormula = { formula: form.escalation_formula }
      }
    }

    try {
      const created = await contractApi.create({
        project: form.project,
        title: form.title,
        client_name: form.client_name || '',
        client_ref: form.client_ref || '',
        customer: form.customer || null,
        contract_type: form.contract_type,
        contract_value: ceilTo3Decimals(form.contract_value).toFixed(3),
        currency: form.currency || null,
        cost_center: form.cost_center || null,
        retention_pct: form.retention_pct ? ceilTo3Decimals(form.retention_pct).toFixed(3) : null,
        retention_cap_pct: form.retention_cap_pct ? ceilTo3Decimals(form.retention_cap_pct).toFixed(3) : null,
        mobilization_advance_pct: form.mobilization_advance_pct ? ceilTo3Decimals(form.mobilization_advance_pct).toFixed(3) : null,
        advance_recovery_pct: form.advance_recovery_pct ? ceilTo3Decimals(form.advance_recovery_pct).toFixed(3) : null,
        has_escalation: !!form.has_escalation,
        escalation_formula: escalationFormula,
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



  return (
    <Modal show={show} onHide={onHide} centered size="lg" backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">New Contract</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            {/* Row 1: Project & Title */}
            <Col md={6}>
              <Form.Label>Project <span className="text-danger">*</span></Form.Label>
              <UniversalSearchableDropdown
                options={options.project || []}
                fetchOptions={fetchers.project}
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
              <Form.Control
                value={form.title || ''}
                onChange={(e) => set('title', e.target.value)}
                placeholder="Enter contract title"
              />
            </Col>

            {/* Row 2: Customer, Client Name & Client Ref */}
            <Col md={4}>
              {/* The client as a customer: the contract's IPC receivables post to its ledger. */}
              <CustomerPicker
                companyId={form.company}
                value={form.customer}
                onChange={(id, customer) => setForm((f) => ({ ...f, customer: id, client_name: f.client_name || customer?.customer_name || '' }))}
              />
            </Col>
            <Col md={4}>
              <Form.Label>Client Name</Form.Label>
              <Form.Control
                value={form.client_name || ''}
                onChange={(e) => set('client_name', e.target.value)}
                placeholder="Enter client name"
              />
            </Col>
            <Col md={4}>
              <Form.Label>Client Ref</Form.Label>
              <Form.Control
                value={form.client_ref || ''}
                onChange={(e) => set('client_ref', e.target.value)}
                placeholder="Enter client reference ID"
              />
            </Col>

            {/* Row 3: Contract Type, Value & Currency */}
            <Col md={4}>
              <Form.Label>Contract Type</Form.Label>
              <UniversalSearchableDropdown
                options={options.contract_type || []}
                value={form.contract_type || ''}
                onChange={(e) => set('contract_type', e.target.value)}
                placeholder="Select contract type"
                showIcon={false}
                valueKey="value"
                labelKey="label"
              />
            </Col>
            <Col md={4}>
              <Form.Label>Contract Value <span className="text-danger">*</span></Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                value={form.contract_value || ''}
                onChange={(e) => set('contract_value', e.target.value)}
                placeholder="Enter contract value"
              />
            </Col>
            <Col md={4}>
              <Form.Label>Currency</Form.Label>
              <UniversalSearchableDropdown
                options={options.currency || []}
                fetchOptions={fetchers.currency}
                value={form.currency || ''}
                onChange={(e) => set('currency', e.target.value)}
                placeholder="Select currency"
                showIcon={false}
                valueKey="value"
                labelKey="label"
              />
            </Col>

            {/* Row 4: Cost Center, Retention & Retention Cap */}
            <Col md={4}>
              <Form.Label>Cost Center (GL tag)</Form.Label>
              <UniversalSearchableDropdown
                options={options.cost_center || []}
                fetchOptions={fetchers.cost_center}
                value={form.cost_center || ''}
                onChange={(e) => set('cost_center', e.target.value)}
                placeholder="Select cost center"
                showIcon={false}
                valueKey="value"
                labelKey="label"
              />
            </Col>
            <Col md={4}>
              <Form.Label>Retention %</Form.Label>
              <Form.Control
                type="number"
                step="0.01"
                value={form.retention_pct ?? ''}
                onChange={(e) => set('retention_pct', e.target.value)}
                placeholder="e.g. 10.00"
              />
            </Col>
            <Col md={4}>
              <Form.Label>Retention Cap %</Form.Label>
              <Form.Control
                type="number"
                step="0.01"
                value={form.retention_cap_pct ?? ''}
                onChange={(e) => set('retention_cap_pct', e.target.value)}
                placeholder="e.g. 5.00"
              />
            </Col>

            {/* Row 5: Advance %, Advance Recovery % & DLP */}
            <Col md={4}>
              <Form.Label>Advance %</Form.Label>
              <Form.Control
                type="number"
                step="0.01"
                value={form.mobilization_advance_pct ?? ''}
                onChange={(e) => set('mobilization_advance_pct', e.target.value)}
                placeholder="e.g. 10.00"
              />
            </Col>
            <Col md={4}>
              <Form.Label>Advance Recovery %</Form.Label>
              <Form.Control
                type="number"
                step="0.01"
                value={form.advance_recovery_pct ?? ''}
                onChange={(e) => set('advance_recovery_pct', e.target.value)}
                placeholder="e.g. 20.00"
              />
            </Col>
            <Col md={4}>
              <Form.Label>DLP (days)</Form.Label>
              <Form.Control
                type="number"
                value={form.defect_liability_days || ''}
                onChange={(e) => set('defect_liability_days', e.target.value)}
                placeholder="e.g. 365"
              />
            </Col>

            {/* Row 6: Start Date & Completion Date */}
            <Col md={6}>
              <Form.Label>Start Date</Form.Label>
              <UniversalDatePicker
                type="date"
                value={form.start_date || ''}
                onChange={(e) => set('start_date', e.target.value)}
              />
            </Col>
            <Col md={6}>
              <Form.Label>Completion Date</Form.Label>
              <UniversalDatePicker
                type="date"
                value={form.completion_date || ''}
                onChange={(e) => set('completion_date', e.target.value)}
              />
            </Col>

            {/* Row 7: Checkbox */}
            <Col md={12}>
              <Form.Check
                label="Has price escalation"
                checked={!!form.has_escalation}
                onChange={(e) => set('has_escalation', e.target.checked)}
              />
            </Col>

            {/* Row 8: Escalation Formula (Conditional) */}
            {form.has_escalation && (
              <Col md={12}>
                <Form.Label>Escalation Formula</Form.Label>
                <Form.Control
                  value={form.escalation_formula || ''}
                  onChange={(e) => set('escalation_formula', e.target.value)}
                  placeholder="e.g. 0.4*(M1/M0)+0.6"
                />
              </Col>
            )}
          </Row>
        </Modal.Body>
        <ModalFooter
          onCancel={onHide}
          submitLabel="Create"
          submitting={submitting}
          submitDisabled={!form.project || !form.title || !form.contract_value}
        />
      </Form>
    </Modal>
  )
}

export default CreateContractModal
