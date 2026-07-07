import { useEffect, useState } from 'react'
import { Button, Form, Modal, Spinner } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { escalationApi } from '../../utils/stakeholderApi'

const SEVERITY = ['low', 'medium', 'high', 'critical'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }))

const EscalationModal = ({ show, onHide, projectCode, companyId, onSuccess }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) setForm({ reason: '', severity: 'medium' })
  }, [show])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.reason?.trim()) return showToast('Reason is required.', 'danger')
    setSubmitting(true)
    try {
      await escalationApi.create({
        company: companyId,
        level: 'project',
        project: projectCode,
        reason: form.reason.trim(),
        severity: form.severity
      })
      showToast('Escalation raised.', 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to raise escalation.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">Raise Escalation</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <div className="mb-3">
            <Form.Label>Reason <span className="text-danger">*</span></Form.Label>
            <Form.Control as="textarea" rows={2} value={form.reason} onChange={(e) => set('reason', e.target.value)} autoFocus />
          </div>
          <UniversalSearchableDropdown options={SEVERITY} value={form.severity} label="Severity" onChange={(e) => set('severity', e.target.value)} showIcon={false} hidePlaceholderOption />
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? (<><Spinner size="sm" className="me-2" />Saving…</>) : 'Raise'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default EscalationModal
