import { useState, useEffect } from 'react'
import { Modal, Button, Form, Spinner, Alert } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { chequePrintApi, openPdfBlob } from '../utils/chequePrintApi'
import { toArray } from '../utils/helper'

/** Reprint a previously-printed cheque. A reason is mandatory and audit-logged. */
const ChequeReprintModal = ({ cheque, onHide, onReprinted, showAlert }) => {
  const [templates, setTemplates] = useState([])
  const [reason, setReason] = useState('')
  const [templateId, setTemplateId] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (cheque) {
      setReason(''); setError('')
      const companyId = cheque.company_id || cheque.company
      if (companyId) {
        chequePrintApi.templates.fetch(companyId)
          .then((res) => {
            const fetched = toArray(res?.data ?? res?.results ?? res)
            setTemplates(fetched)
            const def = fetched.find((t) => t.is_default) || fetched[0]
            setTemplateId(def?.id || '')
          })
          .catch((e) => {
            setTemplates([])
            setError(e.message)
          })
      }
    } else {
      setTemplates([])
    }
  }, [cheque]) // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async (e) => {
    e.preventDefault()
    if (!reason.trim()) { setError('A reason is required to reprint.'); return }
    try {
      setBusy(true); setError('')
      const blob = await chequePrintApi.cheque.reprint(cheque.id, { reason: reason.trim(), template: templateId || undefined })
      openPdfBlob(blob)
      showAlert?.('Cheque reprinted', 'success')
      onReprinted?.()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal show={!!cheque} onHide={onHide} centered>
      <Modal.Header closeButton>
        <Modal.Title><IconifyIcon icon="solar:refresh-square-broken" className="me-2" />Reprint Cheque {cheque ? `#${cheque.cheque_number}` : ''}</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          {error && <Alert variant="danger">{error}</Alert>}
          <Alert variant="warning" className="py-2">
            This cheque has been printed <strong>{cheque?.print_count || 0}×</strong>. A reprint is audit-logged.
          </Alert>
          <Form.Group className="mb-3">
            <Form.Label>Template</Form.Label>
            <Form.Select value={templateId} onChange={(e) => setTemplateId(e.target.value)}>
              <option value="">Auto (bank / company default)</option>
              {templates.map((t) => <option key={t.id} value={t.id}>{t.name}{t.is_default ? ' (default)' : ''}</option>)}
            </Form.Select>
          </Form.Group>
          <Form.Group>
            <Form.Label>Reason <span className="text-danger">*</span></Form.Label>
            <Form.Control as="textarea" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g., printer jam / misalignment / cheque spoiled" />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={onHide} disabled={busy}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={busy}>
            {busy ? <><Spinner animation="border" size="sm" className="me-1" />Reprinting…</> : <><IconifyIcon icon="solar:printer-broken" className="me-1" />Reprint</>}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default ChequeReprintModal
