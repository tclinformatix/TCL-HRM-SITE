'use client'

import { useEffect, useState } from 'react'
import { Form } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import { showToast } from '@/utils/toast'
import { customerApi } from '../utils/customerApi'

/** Put a customer on credit hold (reason required) or release the hold. */
const CreditHoldModal = ({ show, onHide, customer, onSaved }) => {
  const releasing = Boolean(customer?.credit_hold)
  const [reason, setReason] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => { if (show) setReason('') }, [show])

  const handleSubmit = async () => {
    if (!releasing && !reason.trim()) return showToast('Give a reason for the hold.', 'warning')
    setSubmitting(true)
    try {
      await customerApi.customers.creditHold(customer.id, !releasing, reason.trim())
      showToast(releasing ? 'Credit hold released' : 'Customer put on credit hold', 'success')
      onSaved?.()
    } catch (err) {
      showToast(err.message || 'Update failed', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={releasing ? 'Release Credit Hold' : 'Put On Credit Hold'}
      onSubmit={handleSubmit}
      submitLabel={releasing ? 'Release Hold' : 'Put On Hold'}
      submitVariant={releasing ? 'success' : 'danger'}
      submitting={submitting}
    >
      {releasing ? (
        <p className="mb-0 fs-13">
          Release <strong>{customer?.customer_name}</strong>? New orders and deliveries will be checked against the credit limit again.
          <br /><span className="text-muted">Held because: {customer?.credit_hold_reason || '—'}</span>
        </p>
      ) : (
        <Form.Group>
          <Form.Label className="text-dark fs-12 fw-semibold">Reason <span className="text-danger">*</span></Form.Label>
          <Form.Control as="textarea" rows={3} value={reason} onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Cheque bounced, overdue beyond 90 days" />
          <Form.Text className="text-muted fs-11">While on hold, sales orders and deliveries for this customer are blocked.</Form.Text>
        </Form.Group>
      )}
    </AppModal>
  )
}

export default CreditHoldModal
