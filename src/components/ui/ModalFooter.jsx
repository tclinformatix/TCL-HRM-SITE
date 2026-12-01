import React from 'react'
import { Modal } from 'react-bootstrap'
import AppButton from './AppButton'
import { subAnchor } from '@/guidance/anchor'

const ModalFooter = ({
  onCancel,
  onSubmit,
  cancelLabel = 'Cancel',
  submitLabel = 'Submit',
  submitting = false,
  submitVariant = 'primary',
  cancelVariant = 'outline-secondary',
  submitIcon = null,
  cancelIcon = null,
  submitDisabled = false,
  cancelDisabled = false,
  className = '',
  align = 'end',
  showSubmit = true,
  showCancel = true,
  extraRight = null,
  children,
  submitType = 'submit',
  guideId,
}) => {
  return (
    <Modal.Footer className={`gap-2 ${className}`}>
      <div className={`d-flex align-items-center flex-wrap gap-2 w-100 justify-content-${align === 'between' ? 'between' : align === 'start' ? 'start' : 'end'}`}>
        {children && <div className="me-auto">{children}</div>}
        {onCancel && showCancel && (
          <AppButton
            variant={cancelVariant}
            onClick={onCancel}
            disabled={submitting || cancelDisabled}
            icon={cancelIcon}
            type="button"
            {...subAnchor(guideId, 'cancel')}
          >
            {cancelLabel}
          </AppButton>
        )}
        {extraRight}
        {showSubmit && (
          <AppButton
            variant={submitVariant}
            onClick={onSubmit}
            disabled={submitting || submitDisabled}
            loading={submitting}
            icon={submitIcon}
            type={submitType}
            {...subAnchor(guideId, 'submit')}
          >
            {submitLabel}
          </AppButton>
        )}
      </div>
    </Modal.Footer>
  )
}

export default ModalFooter

