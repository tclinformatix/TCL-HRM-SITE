import { useEffect, useState } from 'react'
import { Button, Form, Modal, Spinner } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { ncrApi } from '../../qualityApi'

const DISPOSITION = ['use_as_is', 'rework', 'repair', 'scrap', 'reject'].map((v) => ({ value: v, label: v.replace(/_/g, ' ') }))

const DispositionModal = ({ show, onHide, ncr, onSuccess }) => {
  const [disposition, setDisposition] = useState('rework')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) setDisposition('rework')
  }, [show])

  const submit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await ncrApi.submitDisposition(ncr.id, { disposition })
      showToast('Disposition submitted.', 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to submit disposition.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">Submit Disposition · {ncr?.ncr_ref}</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <UniversalSearchableDropdown
            options={DISPOSITION}
            value={disposition}
            label="Disposition"
            onChange={(e) => setDisposition(e.target.value)}
            showIcon={false}
            hidePlaceholderOption
          />
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? <><Spinner size="sm" className="me-2" />Saving…</> : 'Submit'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default DispositionModal
