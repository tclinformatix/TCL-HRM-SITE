'use client'

import { memo, useState } from 'react'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { showToast } from '@/utils/toast'

/**
 * Reusable CopyButton component that handles copying text to the clipboard
 * with toast feedback and localized state visual confirmation.
 */
const CopyButton = memo(({ text, label }) => {
  const [copied, setCopied] = useState(false)

  const handleCopy = (e) => {
    e.stopPropagation() // Prevent row selection or parent click events
    if (!text) {
      showToast('Nothing to copy', 'warning')
      return
    }

    navigator.clipboard.writeText(text)
      .then(() => {
        setCopied(true)
        showToast(`${label || 'Value'} copied to clipboard!`, 'success')
        setTimeout(() => setCopied(false), 2000)
      })
      .catch(() => {
        showToast('Failed to copy to clipboard', 'danger')
      })
  }

  return (
    <button
      type="button"
      className="btn btn-link p-0 border-0 shadow-none d-inline-flex align-items-center text-muted"
      onClick={handleCopy}
      title={copied ? 'Copied!' : `Copy ${label || 'value'}`}
      style={{
 cursor: 'pointer',
transition: 'color 0.15s' 
}}
      onMouseOver={(e) => {
        e.currentTarget.style.color = 'var(--bs-primary)'
      }}
      onMouseOut={(e) => {
        e.currentTarget.style.color = ''
      }}
    >
      <IconifyIcon icon={copied ? 'solar:check-read-broken' : 'solar:copy-broken'} className="fs-16" />
    </button>
  )
})

CopyButton.displayName = 'CopyButton'

export default CopyButton
