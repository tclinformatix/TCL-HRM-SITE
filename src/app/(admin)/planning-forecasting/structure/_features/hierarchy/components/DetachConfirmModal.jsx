'use client'

import React from 'react'
import { Modal } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import ModalFooter from '@/components/ui/ModalFooter'

const DetachConfirmModal = ({ show, onHide, detachTarget, onConfirm, submitting }) => {
  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-18 fw-semibold text-primary d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:link-broken-minimalistic-broken" />
          Detach Project
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <p className="mb-0">
          Are you sure you want to detach project <strong>{detachTarget?.project?.project_name || 'this project'}</strong> from program <strong>{detachTarget?.program?.name}</strong>?
        </p>
        <p className="text-muted mt-2 mb-0">
          <small>The project will no longer belong to this program, but its data will not be deleted.</small>
        </p>
      </Modal.Body>
      <ModalFooter
        onCancel={onHide}
        cancelVariant="light"
        submitLabel="Detach Project"
        submitVariant="danger"
        onSubmit={onConfirm}
        submitting={submitting}
      />
    </Modal>
  )
}

export default DetachConfirmModal
