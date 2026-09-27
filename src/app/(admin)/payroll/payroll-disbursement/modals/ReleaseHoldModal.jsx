'use client'

import { useEffect, useState } from 'react'
import { Form } from 'react-bootstrap'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import { showToast } from '@/utils/toast'
import { payrollDisbursementApi } from '../utils/payrollDisbursementApi'

/**
 * Release salary holds, with the note that says why they could be released.
 *
 * Releasing does not pay anybody — it only makes the salary payable again, so the next
 * disbursement batch can include it.
 */
const ReleaseHoldModal = ({ show, onHide, holdIds = [], onReleased }) => {
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => { if (show) setNote('') }, [show])

  const handleConfirm = async () => {
    if (!note.trim()) {
      showToast('A note is required to release a salary hold.', 'warning')
      return
    }
    setSubmitting(true)
    try {
      const result = await payrollDisbursementApi.releaseHolds({
        hold_ids: holdIds, note: note.trim(),
      })
      showToast(result?.message || 'Hold released.', 'success')
      onReleased?.()
      onHide()
    } catch (err) {
      showToast(err.message || 'Could not release the hold.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <ActionConfirmModal
      show={show}
      onHide={onHide}
      onConfirm={handleConfirm}
      icon="solar:lock-unlocked-broken"
      actionName="Release"
      variant="success"
      message={`Release ${holdIds.length} salary hold${holdIds.length === 1 ? '' : 's'}? The salary becomes payable in the next disbursement batch.`}
      submitting={submitting}
      irreversible={false}
    >
      <Form.Group className="text-start mt-3">
        <Form.Label>Release note <span className="text-danger">*</span></Form.Label>
        <Form.Control
          as="textarea"
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="What resolved it — e.g. clearance form received"
          disabled={submitting}
        />
      </Form.Group>
    </ActionConfirmModal>
  )
}

export default ReleaseHoldModal
