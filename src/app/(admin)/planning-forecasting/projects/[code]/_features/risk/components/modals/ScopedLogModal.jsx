'use client'

import { useEffect, useState } from 'react'
import { Button, Form, Modal, Spinner } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { assumptionApi, constraintApi } from '../../utils/riskApi'

const SEVERITY = ['low', 'medium', 'high', 'critical'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }))

export default function ScopedLogModal({
  show,
  onHide,
  kind,
  projectCode,
  companyId,
  onSuccess,
}) {
  const isAssumption = kind === 'assumption'
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) {
      setForm(
        isAssumption
          ? { statement: '', validity: 'pending', impact_if_false: '', status: 'open' }
          : { constraint_type: 'time', description: '', severity: 'medium', status: 'active' }
      )
    }
  }, [show, isAssumption])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const api = isAssumption ? assumptionApi : constraintApi
      await api.create({ company: companyId, level: 'project', project: projectCode, ...form })
      showToast(`${isAssumption ? 'Assumption' : 'Constraint'} added.`, 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">
          Add {isAssumption ? 'Assumption' : 'Constraint'}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          {isAssumption ? (
            <>
              <div className="mb-3">
                <Form.Label>Statement</Form.Label>
                <Form.Control as="textarea" rows={2} value={form.statement || ''} onChange={(e) => set('statement', e.target.value)} autoFocus />
              </div>
              <div className="mb-3">
                <Form.Label>Validity</Form.Label>
                <Form.Select value={form.validity || 'pending'} onChange={(e) => set('validity', e.target.value)}>
                  <option value="pending">Pending</option>
                  <option value="valid">Valid</option>
                  <option value="invalid">Invalid</option>
                </Form.Select>
              </div>
              <div>
                <Form.Label>Impact if false</Form.Label>
                <Form.Control as="textarea" rows={2} value={form.impact_if_false || ''} onChange={(e) => set('impact_if_false', e.target.value)} />
              </div>
            </>
          ) : (
            <>
              <div className="mb-3">
                <Form.Label>Type</Form.Label>
                <Form.Select value={form.constraint_type || 'time'} onChange={(e) => set('constraint_type', e.target.value)}>
                  <option value="time">Time</option>
                  <option value="cost">Cost</option>
                  <option value="scope">Scope</option>
                  <option value="quality">Quality</option>
                  <option value="resource">Resource</option>
                </Form.Select>
              </div>
              <div className="mb-3">
                <Form.Label>Description</Form.Label>
                <Form.Control as="textarea" rows={2} value={form.description || ''} onChange={(e) => set('description', e.target.value)} autoFocus />
              </div>
              <div>
                <UniversalSearchableDropdown
                  options={SEVERITY}
                  value={form.severity || ''}
                  label="Severity"
                  onChange={(e) => set('severity', e.target.value)}
                  showIcon={false}
                  hidePlaceholderOption
                />
              </div>
            </>
          )}
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? <><Spinner size="sm" className="me-2" />Saving…</> : 'Add'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
