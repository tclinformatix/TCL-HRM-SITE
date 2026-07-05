'use client'

import { useState, useCallback } from 'react'
import { useModal } from '@/hooks/useModalView'

export function useActionConfirm() {
  const confirmModal = useModal()
  const [confirmConfig, setConfirmConfig] = useState({
    actionName: '',
    message: '',
    variant: 'success',
    onConfirm: () => {},
  })

  const triggerConfirm = useCallback((config) => {
    setConfirmConfig({
      actionName: config.actionName || 'Submit',
      message: config.message || 'Are you sure?',
      variant: config.variant || 'success',
      onConfirm: async () => {
        confirmModal.hide()
        await config.onConfirm()
      },
    })
    confirmModal.show()
  }, [confirmModal])

  return {
    triggerConfirm,
    confirmModalProps: {
      show: confirmModal.open,
      onHide: confirmModal.hide,
      onConfirm: confirmConfig.onConfirm,
      actionName: confirmConfig.actionName,
      variant: confirmConfig.variant,
      message: confirmConfig.message,
    },
  }
}

export default useActionConfirm
