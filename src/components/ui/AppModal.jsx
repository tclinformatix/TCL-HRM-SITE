'use client'

import React from 'react'
import { Modal, Form, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import ModalFooter from './ModalFooter'

const AppModal = ({
  show,
  onHide,
  title,
  size = 'md',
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
  extraFooterContent,
  extraRight = null,
  className = '',
  bodyClassName = '',
  dialogClassName = '',
  scrollable = true,
  animation = true,
  loading = false,
  loadingMessage = 'Loading...',
  onRefresh = null,
  refreshing = false,
}) => {
  const modalBody = (
    <Modal.Body className={bodyClassName}>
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

  const modalFooter = showFooter && (
    <ModalFooter
      onCancel={onHide}
      onSubmit={onSubmit}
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
    >
      {extraFooterContent}
    </ModalFooter>
  )

  return (
    <Modal
      show={show}
      onHide={submitting ? undefined : onHide}
      animation={animation}
      size={size}
      centered={centered}
      backdrop={submitting ? 'static' : backdrop}
      className={['app-modal', className].filter(Boolean).join(' ')}
      dialogClassName={dialogClassName}
      scrollbarPadding={false}
      scrollable={scrollable}
      enforceFocus={false}
    >
      <Modal.Header closeButton={!submitting}>
        <Modal.Title className="fs-16 fw-semibold text-primary d-flex align-items-center">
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
        <Form onSubmit={onSubmit}>
          {modalBody}
          {modalFooter}
        </Form>
      ) : (
        <>
          {modalBody}
          {modalFooter}
        </>
      )}
    </Modal>
  )
}

export default AppModal

