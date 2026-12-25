import React, { useEffect, useRef } from 'react'
import { Modal } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { toIngForm } from '@/utils/verbConjugation'
import { showToast } from '@/utils/toast'
import AppButton from '@/components/ui/AppButton'

const ActionConfirmModal = ({
  show,
  onHide,
  onConfirm,
  icon = 'solar:question-broken',
  title = '',
  actionName = 'Submit',
  actionTimeName = '',
  variant = 'success',
  message = 'Are you sure you want to submit this item?',
  itemName = '',
  submitting = false,
  error = '',
  children = null,
  // Most confirmations guard something irreversible, so this stays the default.
  // Set false where it is not true — saving a draft you can still edit should
  // not claim otherwise, or the warning stops meaning anything.
  irreversible = true,
  // Holds the confirm button back until whatever `children` asks for is filled in.
  confirmDisabled = false,
}) => {
  const containerRef = useRef(null)

  useEffect(() => {
    if (error) {
      showToast(error, 'danger')
      
      const timer = setTimeout(() => {
        try {
          if (!containerRef.current) return
          const domNode = containerRef.current
          const reactKey = Object.keys(domNode).find(
            (k) => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$')
          )
          if (!reactKey) return
          
          let fiber = domNode[reactKey]
          while (fiber) {
            let hook = fiber.memoizedState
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
            fiber = fiber.return
          }
        } catch (e) {
          // Fail silent
        }
      }, 50)

      return () => clearTimeout(timer)
    }
  }, [error])

  const cleanVariant = (variant || '').replace('outline-', '') || 'primary'
  const headerIcon =
    cleanVariant === 'danger' || cleanVariant === 'warning'
      ? 'solar:danger-triangle-broken'
      : cleanVariant === 'success'
      ? 'solar:check-circle-broken'
      : 'solar:info-circle-broken'

  return (
    <Modal show={show} onHide={onHide} centered>
      <div ref={containerRef} style={{ display: 'none' }} />
      <Modal.Header closeButton className="border-0 pb-0">
        <Modal.Title className={`text-${cleanVariant}`}>
          <IconifyIcon icon={headerIcon} className="me-2" />
          {title || `Confirm ${actionName}`}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body className="pt-2">
        <p className="mb-2">{message}</p>
        {itemName && (
          <div className="bg-body-tertiary border p-3 rounded text-break">
            <strong>{itemName}</strong>
          </div>
        )}
        {children && <div className="mt-2">{children}</div>}
        {irreversible && (
          <p className="text-muted mt-3 mb-0">
            <small>This action cannot be undone.</small>
          </p>
        )}
      </Modal.Body>
      <Modal.Footer className="border-0">
        <AppButton
          variant="outline-secondary"
          onClick={onHide}
          disabled={submitting}>
          Cancel
        </AppButton>
        <AppButton variant={cleanVariant} onClick={onConfirm} disabled={submitting || confirmDisabled}>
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
