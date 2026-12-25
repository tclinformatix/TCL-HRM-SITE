import React from 'react'
import AppButton from '@/components/ui/AppButton'

/**
 * A standardized button for opening model audit histories in filter sections.
 * Consistently styled with outline-secondary, size sm, and clipboard check icon.
 */
const ModelHistoryButton = ({ onClick, show = true, children, pill = true, ...props }) => {
  if (!show) return null

  return (
    <AppButton
      variant="soft-secondary"
      onClick={onClick}
      icon={"solar:clipboard-check-broken"}
      pill={pill}
      {...props}
    >
      <span className="d-inline d-sm-none">History</span>
      <span className="d-none d-sm-inline">{children || 'Feature Audit History'}</span>
    </AppButton>
  )
}

export default ModelHistoryButton
