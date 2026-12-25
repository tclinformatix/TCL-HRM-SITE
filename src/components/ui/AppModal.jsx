'use client'

import React, { useRef, useCallback } from 'react'
import { Modal, Form, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import ModalFooter from './ModalFooter'
import { guideAnchor } from '@/guidance/anchor'

const AppModal = ({
  show,
  onHide,
  title,
  titleClassName = 'text-primary',
  headerClassName = '',
  footerClassName = '',
  size = 'md',
  /** react-bootstrap's `fullscreen`, e.g. `'md-down'` for a modal that needs a phone's whole screen. */
  fullscreen = undefined,
  centered = true,
  backdrop = 'static',
  onSubmit,
  submitLabel = 'Submit',
  cancelLabel = 'Cancel',
  submitting = false,
  submitDisabled = false,
  submitVariant = 'primary',
  cancelVariant = 'outline-secondary',
  submitIcon = null,
  cancelIcon = null,
  showFooter = true,
  showSubmit = true,
  showCancel = true,
  children,
  footer = null,
  extraFooterContent,
  extraRight = null,
  className = '',
  bodyClassName = '',
  bodyStyle = {},
  dialogClassName = '',
  scrollable = true,
  animation = true,
  loading = false,
  loadingMessage = 'Loading...',
  onRefresh = null,
  refreshing = false,
  guideId, // page-guide anchors: <guideId> on the body, .submit / .cancel on the footer buttons
}) => {
  const isSubmittingRef = useRef(false)

  const handleFormSubmit = useCallback(
    (e) => {
      if (e && typeof e.preventDefault === 'function') {
        e.preventDefault()
      }
      if (submitting || submitDisabled || loading) {
        return
      }
      if (isSubmittingRef.current) return
      isSubmittingRef.current = true
      queueMicrotask(() => {
        isSubmittingRef.current = false
      })

      if (typeof onSubmit === 'function') {
        onSubmit(e)
      }
    },
    [onSubmit, submitting, submitDisabled, loading]
  )

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === 'Enter') {
        const target = e.target
        const tagName = target?.tagName?.toLowerCase()

        // Allow Enter inside textarea for multi-line inputs; don't hijack button/link clicks
        if (tagName === 'textarea' || tagName === 'button' || tagName === 'a') {
          return
        }

        // If the event was already prevented (e.g. dropdown selection, datepicker)
        if (e.defaultPrevented) {
          return
        }

        // If submit is disabled or currently processing, prevent enter from doing anything
        if (submitting || submitDisabled || loading) {
          e.preventDefault()
          return
        }

        if (typeof onSubmit === 'function') {
          e.preventDefault()
          handleFormSubmit(e)
        }
      }
    },
    [handleFormSubmit, submitDisabled, submitting, loading, onSubmit]
  )

  const modalBody = (
    <Modal.Body
      className={['app-modal-body', bodyClassName].filter(Boolean).join(' ')}
      style={{ overflowY: 'auto', ...bodyStyle }}
      {...guideAnchor(guideId)}
    >
      {loading ? (
        <div className="d-flex flex-column align-items-center justify-content-center py-5 my-3 text-center">
          <div
            className="spinner-border text-primary mb-3"
            role="status"
            style={{ width: '2.25rem', height: '2.25rem', borderWidth: '0.2rem' }}
          >
            <span className="visually-hidden">Loading...</span>
          </div>
          <div className="text-muted fs-13 fw-medium">{loadingMessage}</div>
        </div>
      ) : (
        children
      )}
    </Modal.Body>
  )

  const modalFooter =
    showFooter &&
    (footer ? (
      <Modal.Footer className={footerClassName}>{footer}</Modal.Footer>
    ) : (
      <ModalFooter
        onCancel={onHide}
        onSubmit={onSubmit ? undefined : handleFormSubmit}
        submitLabel={submitLabel}
        cancelLabel={cancelLabel}
        submitting={submitting}
        submitDisabled={submitDisabled || loading}
        submitVariant={submitVariant}
        cancelVariant={cancelVariant}
        submitIcon={submitIcon}
        cancelIcon={cancelIcon}
        showSubmit={showSubmit && !loading}
        showCancel={showCancel}
        extraRight={extraRight}
        submitType="submit"
        guideId={guideId}
        className={footerClassName}
      >
        {extraFooterContent}
      </ModalFooter>
    ))

  return (
    <Modal
      show={show}
      onHide={submitting ? undefined : onHide}
      animation={animation}
      size={size}
      fullscreen={fullscreen}
      centered={centered}
      backdrop={submitting ? 'static' : backdrop}
      className={['app-modal', className].filter(Boolean).join(' ')}
      dialogClassName={dialogClassName}
      scrollable={scrollable}
      enforceFocus={false}
    >
      <Modal.Header closeButton={!submitting} className={headerClassName}>
        <Modal.Title className={['fs-16 fw-semibold d-flex align-items-center flex-wrap gap-1 min-w-0 text-break', titleClassName].filter(Boolean).join(' ')}>
          {title}
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing || submitting}
              className="btn btn-link p-0 text-muted hover-primary border-0 bg-transparent ms-2 d-flex align-items-center justify-content-center"
              style={{ width: '28px', height: '28px', borderRadius: '50%' }}
              title="Refresh"
            >
              {refreshing ? (
                <Spinner animation="border" size="sm" style={{ width: '14px', height: '14px' }} />
              ) : (
                <IconifyIcon icon="solar:restart-broken" className="fs-16" />
              )}
            </button>
          )}
        </Modal.Title>
      </Modal.Header>
      {onSubmit ? (
        <Form
          onSubmit={handleFormSubmit}
          onKeyDown={handleKeyDown}
          noValidate
          className="app-modal-wrapper d-flex flex-column flex-grow-1 overflow-hidden"
        >
          {modalBody}
          {modalFooter}
        </Form>
      ) : (
        <div
          onKeyDown={handleKeyDown}
          className="app-modal-wrapper d-flex flex-column flex-grow-1 overflow-hidden"
        >
          {modalBody}
          {modalFooter}
        </div>
      )}
    </Modal>
  )
}

export default AppModal

