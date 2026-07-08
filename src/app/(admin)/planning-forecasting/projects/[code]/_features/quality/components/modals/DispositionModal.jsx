import { useEffect, useState } from 'react'
import { Form, Modal } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import ModalFooter from '@/components/ui/ModalFooter'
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
              <span className="spinner-border spinner-border-sm me-2" />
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
        <ModalFooter
          onCancel={onHide}
          cancelLabel="Cancel"
          submitLabel="Submit"
          submitting={submitting}
          submitVariant="primary"
          submitDisabled={utilsLoading}
          cancelDisabled={utilsLoading}
          className="bg-light py-2"
        />
      </Form>
    </Modal>
  )
}

export default DispositionModal
