import React from 'react'
import AppButton from '@/components/AppButton'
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
      {...props}
    >
      <IconifyIcon icon="solar:clipboard-check-broken" className="me-1 fs-16" />
      {children || 'Audit History'}
    </AppButton>
  )
}

export default ModelHistoryButton
