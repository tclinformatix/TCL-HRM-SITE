import React, { useEffect } from 'react'
import { Modal } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { toIngForm } from '@/utils/verbConjugation'
import { showToast } from '@/utils/toast'
import AppButton from '@/components/AppButton'

const ActionConfirmModal = ({
  show,
  onHide,
  onConfirm,
  icon = 'solar:question-broken',
  actionName = 'Submit',
  actionTimeName = '',
  variant = 'success',
  message = 'Are you sure you want to submit this item?',
  itemName = '',
  submitting = false,
  error = '',
  children = null,
}) => {
  // Capture current Fiber node during render
  const currentFiber = React.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED?.ReactCurrentOwner?.current

  useEffect(() => {
    if (error) {
      showToast(error, 'danger')
      
      // Reset parent's error state to allow future identical error notifications
      try {
        let parentFiber = currentFiber?.return
        while (parentFiber) {
          let hook = parentFiber.memoizedState
          let found = false
          while (hook && typeof hook === 'object') {
            if (hook.memoizedState === error && hook.queue && typeof hook.queue.dispatch === 'function') {
              hook.queue.dispatch('')
              found = true
              break
            }
            hook = hook.next
          }
          if (found) break
          parentFiber = parentFiber.return
        }
      } catch (e) {
        // Fail-silent in case React internals change
      }
    }
  }, [error, currentFiber])

  return (
    <Modal show={show} onHide={onHide} centered>
      <Modal.Header closeButton className="border-0 pb-0">
        <Modal.Title className={`text-${variant}`}>
          <IconifyIcon icon={`solar:${variant}-triangle-broken`} className="me-2" />
          Confirm {actionName}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body className="pt-2">
        <p className="mb-2">{message}</p>
        {itemName && (
          <div className="bg-light p-3 rounded">
            <strong>{itemName}</strong>
          </div>
        )}
        {children && <div className="mt-2">{children}</div>}
        <p className="text-muted mt-3 mb-0">
          <small>This action cannot be undone.</small>
        </p>
      </Modal.Body>
      <Modal.Footer className="border-0">
        <AppButton
          variant="outline-secondary"
          onClick={onHide}
          disabled={submitting}>
          Cancel
        </AppButton>
        <AppButton variant={variant} onClick={onConfirm} disabled={submitting}>
          {submitting ? (
            <>
              <span className="spinner-border spinner-border-sm me-2" />
              {actionTimeName ? actionTimeName : toIngForm(actionName)}
            </>
          ) : (
            <>
              <IconifyIcon icon={icon} className="" />
              {actionName}
            </>
          )}
        </AppButton>
      </Modal.Footer>
    </Modal>
  )
}

export default ActionConfirmModal
