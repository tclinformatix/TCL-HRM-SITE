import { useState, useEffect, useMemo } from 'react'
import { Modal, Form, Spinner, Alert } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useOpt from '@/hooks/useOpt'
import { chequePrintApi, openPdfBlob } from '../utils/chequePrintApi'
import { toArray } from '../utils/helper'
import { showToast } from '@/utils/toast'
import AppButton from '@/components/ui/AppButton'

/** Reprint a previously-printed cheque. A reason is mandatory and audit-logged. */
const ChequeReprintModal = ({ cheque, companyId, onHide, onReprinted, showAlert }) => {
  const [templates, setTemplates] = useState([])
  const [reason, setReason] = useState('')
  const [templateId, setTemplateId] = useState('')
  const [busy, setBusy] = useState(false)

  const baseOptions = useOpt(
    templates,
    'id',
    (t) => `${t.name}${t.is_default ? ' (default)' : ''}`
  )

  const templateOptions = useMemo(() => {
    return [
      { value: '', label: 'Auto (bank / company default)' },
      ...baseOptions
    ]
  }, [baseOptions])

  useEffect(() => {
    if (cheque) {
      setReason('')
      // The register list serializer omits `company`, so fall back to the
      // company selected in the page (passed down from ChequeTableSection).
      const cid = cheque.company_id || cheque.company || companyId
      if (cid) {
        chequePrintApi.templates.fetch({ company: cid })
          .then((res) => {
            const fetched = toArray(res?.data ?? res?.results ?? res)
            setTemplates(fetched)
            const def = fetched.find((t) => t.is_default) || fetched[0]
            setTemplateId(def?.id || '')
          })
          .catch((e) => {
            setTemplates([])
            showToast(e.message || 'Failed to fetch templates', 'danger')
          })
      }
    } else {
      setTemplates([])
    }
  }, [cheque, companyId]) // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async (e) => {
    e.preventDefault()
    if (!reason.trim()) { showToast('A reason is required to reprint.', 'danger'); return }
    try {
      setBusy(true)
      const blob = await chequePrintApi.cheque.reprint(cheque.id, { reason: reason.trim(), template: templateId || undefined })
      openPdfBlob(blob)
      showAlert?.('Cheque reprinted', 'success')
      onReprinted?.()
    } catch (err) {
      showToast(err.message || 'An error occurred', 'danger')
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
          <Alert variant="warning" className="py-2">
            This cheque has been printed <strong>{cheque?.print_count || 0}×</strong>. A reprint is audit-logged.
          </Alert>
          <Form.Group className="mb-3">
            <UniversalSearchableDropdown
              label="Template"
              options={templateOptions}
              value={templateId}
              onChange={(e) => setTemplateId(e.target.value)}
              placeholder="Select Template..."
              showIcon={false}
            />
          </Form.Group>
          <Form.Group>
            <Form.Label>Reason <span className="text-danger">*</span></Form.Label>
            <Form.Control as="textarea" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g., printer jam / misalignment / cheque spoiled" />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <AppButton variant="outline-secondary" onClick={onHide} disabled={busy}>Cancel</AppButton>
          <AppButton variant="primary" type="submit" disabled={busy}>
            {busy ? <><Spinner animation="border" size="sm" className="" />Reprinting…</> : <><IconifyIcon icon="solar:printer-broken" className="" />Reprint</>}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default ChequeReprintModal
