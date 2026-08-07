'use client'

import { useState } from 'react'
import { Modal } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import SignatoryCard, { hasSignatoryData } from '@/components/signatory/SignatoryCard'

// Renders nothing when the record has no signatories configured. Otherwise renders
// a "Signatory Approval" trigger button that opens the full SignatoryCard in a modal.
const SignatoryApprovalButton = ({
  signatory_details = {},
  signatory_history = {},
  objectId,
  taskId,
  modelName,
  status,
  uiPermissions = {},
  onActionSuccess,
  isHrm = false,
  taskType,
  className = '',
}) => {
  const [show, setShow] = useState(false)

  if (!hasSignatoryData(signatory_details)) return null

  return (
    <>
      <AppButton variant="soft-primary" icon="solar:users-group-two-rounded-broken" size="sm" className={className !== '' ? `${className} d-flex align-items-center gap-2` : 'd-flex align-items-center gap-2'} onClick={() => setShow(true)}>
        Signatory Approvals
      </AppButton>

      <Modal show={show} onHide={() => setShow(false)} size="lg" dialogClassName="modal-fixed-height" centered>
        <Modal.Body>
          <SignatoryCard
            asModal
            onModalClose={() => setShow(false)}
            signatory_details={signatory_details}
            signatory_history={signatory_history}
            objectId={objectId}
            taskId={taskId}
            modelName={modelName}
            status={status}
            uiPermissions={uiPermissions}
            onActionSuccess={onActionSuccess}
            isHrm={isHrm}
            taskType={taskType}
          />
        </Modal.Body>
      </Modal>
    </>
  )
}

export default SignatoryApprovalButton
