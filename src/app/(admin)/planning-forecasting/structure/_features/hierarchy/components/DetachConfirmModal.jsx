'use client'

import React from 'react'
import { ActionConfirmModal } from '@/core'

const DetachConfirmModal = ({ show, onHide, detachTarget, onConfirm, submitting }) => {
  const projectName = detachTarget?.project?.project_name || 'this project'
  const programName = detachTarget?.program?.name || 'this program'

  return (
    <ActionConfirmModal
      show={show}
      onHide={onHide}
      onConfirm={onConfirm}
      variant="danger"
      title="Detach Project"
      actionName="Detach Project"
      icon="solar:link-broken-minimalistic-broken"
      message={`Are you sure you want to detach project "${projectName}" from program "${programName}"? The project will no longer belong to this program, but its data will not be deleted.`}
      itemName={projectName}
      submitting={submitting}
    />
  )
}

export default DetachConfirmModal
