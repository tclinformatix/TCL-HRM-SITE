import { useEffect, useState } from 'react'
import { Button, Form, Modal, Spinner } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import { ncrApi } from '../../qualityApi'

const DispositionModal = ({ show, onHide, ncr, utilsData, utilsLoading, onSuccess }) => {
  const [disposition, setDisposition] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const dispositionOptions = useOpt(utilsData?.disposition_choice)

  useEffect(() => {
    if (show) {
      const firstChoice = utilsData?.disposition_choice ? Object.keys(utilsData.disposition_choice)[0] : 'rework'
      setDisposition(firstChoice)
    }
  }, [show, utilsData])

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
          {utilsLoading ? (
            <div className="text-center py-5 text-muted">
              <Spinner animation="border" size="sm" className="me-2" />
              Loading options…
            </div>
          ) : (
            <UniversalSearchableDropdown
              options={dispositionOptions}
              value={disposition}
              label="Disposition"
              onChange={(e) => setDisposition(e.target.value)}
              showIcon={false}
              hidePlaceholderOption
            />
          )}
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting || utilsLoading}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting || utilsLoading}>
            {submitting ? <><Spinner size="sm" className="me-2" />Saving…</> : 'Submit'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default DispositionModal
