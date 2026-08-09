'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import { useEffect, useState } from 'react'
import { Col, Form, Modal, Row } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import AppButton from '@/components/ui/AppButton'
import ModalFooter from '@/components/ui/ModalFooter'
import { showToast } from '@/utils/toast'
import GLPreviewPanel from '@/components/planning/GLPreviewPanel'
import { revenueRecognitionApi } from '../../../../utils/constructionApi'
import { Amount } from '../../ipc/IpcTab'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'

const n = (v) => Number(v) || 0

const revRecGlLines = (r) => {
  const lines = []
  const periodCost = n(r.period_cost)
  if (periodCost) {
    lines.push({
      account: 'COGS',
      debit: periodCost,
      description: 'Cost relieved',
    })
    lines.push({
      account: 'WIP',
      credit: periodCost,
    })
  }
  const dUnbilled = n(r.d_unbilled ?? r.unbilled_amount)
  const dDeferred = n(r.d_deferred ?? r.deferred_amount)
  const adj = n(r.revenue_adjustment)
  if (dUnbilled) {
    lines.push({
      account: 'Unbilled Receivable',
      debit: dUnbilled,
    })
    lines.push({
      account: 'Revenue',
      credit: dUnbilled,
    })
  } else if (dDeferred) {
    lines.push({
      account: 'Revenue',
      debit: dDeferred,
    })
    lines.push({
      account: 'Deferred Revenue',
      credit: dDeferred,
    })
  } else if (adj) {
    lines.push(adj > 0 ? {
      account: 'Unbilled Receivable',
      debit: adj,
    } : {
      account: 'Revenue',
      debit: -adj,
    })
    lines.push(adj > 0 ? {
      account: 'Revenue',
      credit: adj,
    } : {
      account: 'Deferred Revenue',
      credit: -adj,
    })
  }
  return lines
}

const RevRecModal = ({ show, onHide, companyId, onSaved }) => {
  const [form, setForm] = useState({})
  const [preview, setPreview] = useState(null)
  const [busy, setBusy] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const {
    options,
    fetchers,
    handleClearFilters,
  } = useDependencyDropdowns(revenueRecognitionApi.getUtils, {
    company: {
      value: companyId,
      queryParamKey: 'company_id',
    },
    contract: {
      dependsOn: 'company',
      apiKey: 'contract',
      queryParamKey: 'contract_id',
      valueKey: 'id',
      labelKey: (c) => `${c.contract_no} — ${c.title}`,
    },
    method: {
      apiKey: 'static',
      responseKey: 'method_choice',
      valueKey: 'id',
      labelKey: 'name',
    },
  }, {
    syncUrl: false,
  })

  useEffect(() => {
    if (show) {
      setForm({
        method: 'cost_to_cost',
        as_of_date: new Date().toISOString().slice(0, 10),
        contract: '',
        percent_complete: '',
        estimated_cost: '',
        period_label: '',
      })
      setPreview(null)
      handleClearFilters()
    }
  }, [show, handleClearFilters])

  const set = (k, v) => {
    setForm((f) => ({
      ...f,
      [k]: v,
    }))
    setPreview(null)
  }

  const runPreview = async () => {
    if (!form.contract) {
      showToast('Select a contract.', 'warning')
      return
    }
    if (['measured', 'manual'].includes(form.method) && (form.percent_complete === '' || form.percent_complete == null)) {
      showToast('Percent Complete is required for the selected method.', 'warning')
      return
    }
    setBusy(true)
    try {
      const d = await revenueRecognitionApi.preview({
        contract: form.contract,
        method: form.method,
        percent_complete: ['measured', 'manual'].includes(form.method) ? Number(form.percent_complete) : undefined,
        estimated_cost: form.estimated_cost ? Number(form.estimated_cost) : undefined,
      })
      setPreview(d?.data || d)
    } catch (err) {
      showToast(err.message || 'Preview failed.', 'danger')
    } finally {
      setBusy(false)
    }
  }

  const create = async (e) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault()
    }
    if (!form.contract) {
      showToast('Select a contract.', 'warning')
      return
    }
    if (['measured', 'manual'].includes(form.method) && (form.percent_complete === '' || form.percent_complete == null)) {
      showToast('Percent Complete is required for the selected method.', 'warning')
      return
    }
    setSubmitting(true)
    try {
      await revenueRecognitionApi.createRun({
        contract: form.contract,
        method: form.method,
        percent_complete: ['measured', 'manual'].includes(form.method) ? Number(form.percent_complete) : undefined,
        estimated_cost: form.estimated_cost ? Number(form.estimated_cost) : undefined,
        as_of_date: form.as_of_date,
        period_label: form.period_label || '',
      })
      showToast('Recognition run created (draft).', 'success')
      onSaved()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to create run.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered size="lg" backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">POC Revenue Recognition</Modal.Title>
      </Modal.Header>
      <Form onSubmit={create}>
        <Modal.Body>
          <Row className="g-3 mb-2">
            <Col md={6}>
              <Form.Label>Contract <span className="text-danger">*</span></Form.Label>
              <UniversalSearchableDropdown
                options={options.contract || []}
                fetchOptions={fetchers.contract}
                value={form.contract || ''}
                onChange={(e) => set('contract', e.target.value)}
                placeholder="Select contract"
                showIcon={false}
                valueKey="value"
                labelKey="label"
              />
            </Col>
            <Col md={3}>
              <UniversalSearchableDropdown
                label="Method"
                options={options.method || []}
                value={form.method || ''}
                onChange={(e) => set('method', e.target.value)}
                showIcon={false}
                isClearable={false}
              />
            </Col>
            <Col md={3}>
              <Form.Label>As Of</Form.Label>
              <UniversalDatePicker
                type="date"
                value={form.as_of_date || ''}
                onChange={(e) => set('as_of_date', e.target.value)}
              />
            </Col>

            {['measured', 'manual'].includes(form.method) && (
              <Col md={4}>
                <Form.Label>Percent Complete (%) <span className="text-danger">*</span></Form.Label>
                <Form.Control
                  type="number"
                  step="0.001"
                  min="0"
                  max="100"
                  placeholder="0.000"
                  value={form.percent_complete || ''}
                  onChange={(e) => set('percent_complete', e.target.value)}
                />
              </Col>
            )}

            <Col md={4}>
              <Form.Label>Estimated Cost Override</Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                placeholder="0.000"
                value={form.estimated_cost || ''}
                onChange={(e) => set('estimated_cost', e.target.value)}
              />
            </Col>

            <Col md={4}>
              <Form.Label>Period Label</Form.Label>
              <Form.Control
                type="text"
                placeholder="e.g. Jul-2026"
                value={form.period_label || ''}
                onChange={(e) => set('period_label', e.target.value)}
              />
            </Col>
          </Row>

          <div className="mt-3 mb-2">
            <AppButton variant="soft-primary" size="sm" icon="solar:calculator-broken" loading={busy} onClick={runPreview}>
              Preview Run
            </AppButton>
          </div>

          {preview && (
            <div className="mt-3 border p-3 rounded bg-light-subtle">
              <Row className="g-2 mb-2">
                <Col md={4} xs={6} className="mb-2">
                  <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: '0.65rem' }}>% Complete</div>
                  <div className="fw-bold font-monospace fs-14">
                    {preview.percent_complete != null ? `${Number(preview.percent_complete).toFixed(3)}%` : '—'}
                  </div>
                </Col>
                <Col md={4} xs={6} className="mb-2">
                  <Amount label="Earned (Rev to date)" value={preview.recognised_revenue_to_date} />
                </Col>
                <Col md={4} xs={6} className="mb-2">
                  <Amount label="Billed to date" value={preview.billed_to_date} />
                </Col>
                <Col md={4} xs={6} className="mb-2">
                  <Amount label="Period Cost" value={preview.period_cost} />
                </Col>
                <Col md={4} xs={6} className="mb-2">
                  <Amount label="Unbilled" value={preview.unbilled_amount} />
                </Col>
                <Col md={4} xs={6} className="mb-2">
                  <Amount label="Deferred" value={preview.deferred_amount} />
                </Col>
              </Row>
              <GLPreviewPanel
                lines={revRecGlLines(preview)}
                title="GL Preview — on post"
                note="Relieves cost to COGS and books the earned−billed difference."
              />
            </div>
          )}
        </Modal.Body>
        <ModalFooter
          onCancel={onHide}
          submitLabel="Create Run"
          submitting={submitting}
          submitDisabled={!form.contract}
        />
      </Form>
    </Modal>
  )
}

export default RevRecModal
