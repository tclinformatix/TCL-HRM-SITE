'use client'

/**
 * The "?" beside a page title that opens the page's guide.
 *
 * Renders nothing when the page has no guide or sits outside the admin layout,
 * so <PageTitle> can include it unconditionally and pages gain the button the
 * day their guide is registered -- no page edit needed.
 *
 * Hover or focus starts downloading the guide and the panel, so by the time
 * the click lands the chunks are usually already there.
 */
import { useEffect, useState } from 'react'
import { OverlayTrigger, Tooltip } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useGuidance } from '../GuidanceContext'

const GuideButton = ({ guideKey }) => {
  const guidance = useGuidance()
  const key = guideKey || guidance?.routeKey
  const available = Boolean(guidance && guidance.hasGuide(key))
  const setPageKey = guidance?.setPageKey
  const isSeen = guidance?.isSeen
  const status = guidance?.status
  // Read after mount: localStorage does not exist during server rendering, and
  // reading it in render would make the first paint disagree with hydration.
  const [isNew, setIsNew] = useState(false)

  useEffect(() => {
    if (available) setIsNew(!isSeen(key))
  }, [available, key, isSeen, status])

  useEffect(() => {
    if (!available || !setPageKey) return undefined
    setPageKey(key)
    return () => setPageKey(null)
  }, [available, key, setPageKey])

  if (!available) return null

  const open = guidance.panelOpen && guidance.activeKey === key

  return (
    <OverlayTrigger
      placement="bottom"
      overlay={
        <Tooltip id="guide-button-tip" className="pe-none">
          Page guide <span className="opacity-75">(Shift + ?)</span>
        </Tooltip>
      }
    >
      <button
        type="button"
        className={`guide-button ${isNew ? 'is-new' : ''} ${open ? 'is-active' : ''}`}
        aria-label="Open the guide for this page"
        aria-haspopup="dialog"
        aria-keyshortcuts="Shift+?"
        aria-expanded={open}
        onPointerEnter={() => guidance.prefetch(key)}
        onFocus={() => guidance.prefetch(key)}
        onClick={(e) => {
          e.currentTarget.blur()
          if (open) guidance.closePanel()
          else guidance.openPanel(key)
        }}
      >
        <IconifyIcon icon="solar:question-circle-broken" className="fs-18" />
        {isNew && <span className="guide-button-dot" aria-hidden="true" />}
      </button>
    </OverlayTrigger>
  )
}

export default GuideButton
