'use client'

import { useEffect, useState } from 'react'
import { Button, Col, Form, Modal, Row } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import AppButton from '@/components/ui/AppButton'
import { showToast } from '@/utils/toast'
import GLPreviewPanel from '@/components/planning/GLPreviewPanel'
import { revenueRecognitionApi } from '../../../../utils/constructionApi'
import { Amount } from '../../ipc/IpcTab'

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

const RevRecModal = ({ show, onHide, contracts, onSaved }) => {
  const [form, setForm] = useState({})
  const [preview, setPreview] = useState(null)
  const [busy, setBusy] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) {
      setForm({
        method: 'percent_complete',
        as_of_date: new Date().toISOString().slice(0, 10),
      })
      setPreview(null)
    }
  }, [show])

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
    setBusy(true)
    try {
      const d = await revenueRecognitionApi.preview({
        contract: form.contract,
        method: form.method,
        as_of_date: form.as_of_date,
      })
      setPreview(d?.data || d)
    } catch (err) {
      showToast(err.message || 'Preview failed.', 'danger')
    } finally {
      setBusy(false)
    }
  }

  const create = async () => {
    if (!form.contract) {
      showToast('Select a contract.', 'warning')
      return
    }
    setSubmitting(true)
    try {
      await revenueRecognitionApi.createRun({
        contract: form.contract,
        method: form.method,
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

  const contractOptions = contracts.map((c) => ({
    value: String(c.id),
    label: `${c.contract_no} — ${c.title}`,
  }))

  return (
    <Modal show={show} onHide={onHide} centered size="lg" backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">POC Revenue Recognition</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <Row className="g-3 mb-2">
          <Col md={6}>
            <Form.Label>Contract <span className="text-danger">*</span></Form.Label>
            <UniversalSearchableDropdown
              options={contractOptions}
              value={form.contract || ''}
              onChange={(e) => set('contract', e.target.value)}
              placeholder="Select contract"
              showIcon={false}
            />
          </Col>
          <Col md={3}>
            <Form.Label>Method</Form.Label>
            <Form.Select value={form.method} onChange={(e) => set('method', e.target.value)}>
              <option value="percent_complete">% Complete (cost)</option>
              <option value="units_complete">Units complete</option>
              <option value="manual">Manual</option>
            </Form.Select>
          </Col>
          <Col md={3}>
            <Form.Label>As Of</Form.Label>
            <Form.Control
              type="date"
              value={form.as_of_date || ''}
              onChange={(e) => set('as_of_date', e.target.value)}
            />
          </Col>
        </Row>
        <AppButton variant="soft-primary" size="sm" icon="solar:calculator-broken" loading={busy} onClick={runPreview}>
          Preview
        </AppButton>
        {preview && (
          <div className="mt-3">
            <Row className="g-2 mb-2">
              <Col md={3} xs={6} className="mb-2">
                <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: '0.6rem' }}>% Complete</div>
                <div className="fw-bold">
                  {preview.percent_complete != null ? `${Number(preview.percent_complete).toFixed(1)}%` : '—'}
                </div>
              </Col>
              <Amount label="Earned (Rev to date)" value={preview.recognised_revenue_to_date} />
              <Amount label="Billed to date" value={preview.billed_to_date} />
              <Amount label="Period Cost" value={preview.period_cost} />
              <Amount label="Unbilled" value={preview.unbilled_amount} />
              <Amount label="Deferred" value={preview.deferred_amount} />
            </Row>
            <GLPreviewPanel
              lines={revRecGlLines(preview)}
              title="GL Preview — on post"
              note="Relieves cost to COGS and books the earned−billed difference."
            />
          </div>
        )}
      </Modal.Body>
      <Modal.Footer className="bg-light py-2">
        <Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button>
        <Button variant="primary" onClick={create} disabled={submitting || !form.contract}>
          {submitting ? 'Creating…' : 'Create Draft Run'}
        </Button>
      </Modal.Footer>
    </Modal>
  )
}

export default RevRecModal
