import React from 'react'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * A standardized button for opening model audit histories in filter sections.
 * Consistently styled with outline-secondary, size sm, and clipboard check icon.
 */
const ModelHistoryButton = ({ onClick, show = true, children, ...props }) => {
  if (!show) return null

  return (
    <AppButton
      variant="soft-secondary"
      onClick={onClick}
      icon={"solar:clipboard-check-broken"}
      {...props}
    >
      {children || 'Audit History'}
    </AppButton>
  )
}

export default ModelHistoryButton
