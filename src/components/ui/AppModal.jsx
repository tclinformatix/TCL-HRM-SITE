'use client'

import React from 'react'
import { Modal, Form } from 'react-bootstrap'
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
}) => {
  const modalBody = (
    <Modal.Body className={bodyClassName}>
      {children}
    </Modal.Body>
  )

  const modalFooter = showFooter && (
    <ModalFooter
      onCancel={onHide}
      onSubmit={onSubmit}
      submitLabel={submitLabel}
      cancelLabel={cancelLabel}
      submitting={submitting}
      submitDisabled={submitDisabled}
      submitVariant={submitVariant}
      cancelVariant={cancelVariant}
      submitIcon={submitIcon}
      cancelIcon={cancelIcon}
      showSubmit={showSubmit}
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
      size={size}
      centered={centered}
      backdrop={submitting ? 'static' : backdrop}
      className={className}
      dialogClassName={dialogClassName}
      scrollbarPadding={false}
      scrollable={scrollable}
    >
      <Modal.Header closeButton={!submitting}>
        <Modal.Title className="fs-16 fw-semibold text-primary">
          {title}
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
