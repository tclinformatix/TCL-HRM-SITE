import { useEffect, useState } from 'react'
import { Button, Form, Modal, Spinner } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { ncrApi } from '../../qualityApi'

const NCR_SEVERITY = ['low', 'medium', 'high', 'critical'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }))

const NcrModal = ({ show, onHide, companyId, onSuccess }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) setForm({ severity: 'medium', description: '', nonconformity_detail: '' })
  }, [show])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.description?.trim()) return showToast('Description is required.', 'danger')
    setSubmitting(true)
    try {
      await ncrApi.create({
        company_id: companyId,
        severity: form.severity,
        description: form.description.trim(),
        nonconformity_detail: form.nonconformity_detail,
      })
      showToast('NCR raised.', 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to raise NCR.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">New NCR</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <div className="mb-3">
            <UniversalSearchableDropdown
              options={NCR_SEVERITY}
              value={form.severity}
              label="Severity"
              onChange={(e) => set('severity', e.target.value)}
              showIcon={false}
              hidePlaceholderOption
            />
          </div>
          <div className="mb-3">
            <Form.Label>Description <span className="text-danger">*</span></Form.Label>
            <Form.Control as="textarea" rows={2} value={form.description} onChange={(e) => set('description', e.target.value)} autoFocus />
          </div>
          <div>
            <Form.Label>Non-conformity detail</Form.Label>
            <Form.Control as="textarea" rows={2} value={form.nonconformity_detail} onChange={(e) => set('nonconformity_detail', e.target.value)} />
          </div>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? <><Spinner size="sm" className="me-2" />Saving…</> : 'Raise'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default NcrModal
