'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import {
  dismissPrompt,
  enableWebPush,
  isPromptDismissed,
  isWebPushSupported,
  notificationPermission,
  syncWebPushDevice,
} from '@/utils/webPush'

const isSignedIn = () => {
  try {
    return Boolean(localStorage.getItem('auth_session'))
  } catch {
    return false
  }
}

/**
 * Registers this browser for push notifications once permission is granted,
 * and otherwise offers a one-time "enable" card. Renders nothing on the auth
 * pages, when signed out, or when web push is unavailable or unconfigured.
 */
const WebPushPrompt = () => {
  const pathname = usePathname()
  const onAuthPage = !pathname || pathname.startsWith('/auth')
  const [showPrompt, setShowPrompt] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (onAuthPage || !isSignedIn()) {
      setShowPrompt(false)
      return undefined
    }
    let cancelled = false
    isWebPushSupported().then((supported) => {
      if (cancelled || !supported) return
      const permission = notificationPermission()
      if (permission === 'granted') syncWebPushDevice()
      else if (permission === 'default' && !isPromptDismissed()) setShowPrompt(true)
    })
    return () => {
      cancelled = true
    }
  }, [onAuthPage])

  if (!showPrompt) return null

  const enable = async () => {
    setBusy(true)
    const permission = await enableWebPush()
    setBusy(false)
    // Granted or refused, the browser remembers; only "default" may ask again.
    if (permission !== 'default') setShowPrompt(false)
  }

  const later = () => {
    dismissPrompt()
    setShowPrompt(false)
  }

  return (
    <div
      role="dialog"
      aria-label="Enable notifications"
      className="card shadow border"
      style={{ position: 'fixed', top: 80, right: 20, zIndex: 1080, maxWidth: 340 }}
    >
      <div className="card-body p-3 position-relative">
        <button
          type="button"
          className="btn-close position-absolute"
          style={{ top: 10, right: 10, fontSize: 10 }}
          aria-label="Close"
          onClick={later}
          disabled={busy}
        />
        <div className="d-flex align-items-start gap-2 pe-3">
          <IconifyIcon icon="solar:bell-bing-bold-duotone" className="text-primary flex-shrink-0" style={{ fontSize: 24 }} />
          <div>
            <h6 className="mb-1">Turn on notifications</h6>
            <p className="mb-2 text-muted small">
              Get approvals and updates even when this tab is closed.
            </p>
            <div className="d-flex gap-2">
              <AppButton size="sm" variant="primary" onClick={enable} disabled={busy}>
                {busy ? 'Enabling…' : 'Enable'}
              </AppButton>
              <AppButton size="sm" variant="light" onClick={later} disabled={busy}>
                Not now
              </AppButton>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default WebPushPrompt
