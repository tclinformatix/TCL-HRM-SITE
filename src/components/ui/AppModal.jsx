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
  showFooter = true,
  showSubmit = true,
  children,
  extraFooterContent,
  className = '',
  bodyClassName = '',
}) => {
  const modalBody = (
    <Modal.Body className={bodyClassName}>
      {children}
    </Modal.Body>
  )

  const modalFooter = showFooter && (
    <ModalFooter
      onCancel={onHide}
      submitLabel={submitLabel}
      cancelLabel={cancelLabel}
      submitting={submitting}
      submitDisabled={submitDisabled}
      showSubmit={showSubmit}
    >
      {extraFooterContent}
    </ModalFooter>
  )

  return (
    <Modal
      show={show}
      onHide={onHide}
      size={size}
      centered={centered}
      backdrop={backdrop}
      className={className}
    >
      <Modal.Header closeButton>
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
