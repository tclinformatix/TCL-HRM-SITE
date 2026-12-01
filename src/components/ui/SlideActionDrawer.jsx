'use client'

import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import { Button, Modal } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * SlideActionDrawer
 * 
 * An ultra-smooth, responsive action dock that expands horizontally from right to left
 * on desktop, and opens a clean, focused action modal on mobile to prevent overflow.
 * Designed for secondary actions (Audit History, Sync, Export, etc.), while essential actions
 * like Reset and Create remain directly visible in their proper semantic locations.
 */
const SlideActionDrawer = ({
  actions = null,
  totalActionsCount = 4,
  label = 'More Actions',
  closeLabel = 'Close',
  className = '',
  alwaysDrawer = false,
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const [trackWidth, setTrackWidth] = useState(0)
  const [domCount, setDomCount] = useState(null)
  const [showMobileModal, setShowMobileModal] = useState(false)
  const [isMobile, setIsMobile] = useState(false)

  const containerRef = useRef(null)
  const trackRef = useRef(null)

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(typeof window !== 'undefined' && window.innerWidth < 768)
    }
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  // Dynamically count valid action children (recursively unwrapping fragments)
  const actionCount = useMemo(() => {
    const countNodes = (nodes) => {
      let count = 0
      React.Children.forEach(nodes, (child) => {
        if (!child) return
        if (child.type === React.Fragment) {
          count += countNodes(child.props?.children)
        } else if (child.props?.show === false || child.props?.hidden) {
          return
        } else if (
          ('onExport' in (child.props || {}) || child.type?.name === 'ExportDropdown' || child.type?.displayName === 'ExportDropdown') &&
          (!child.props?.can?.export && !child.props?.can?.excel_export)
        ) {
          return
        } else {
          count++
        }
      })
      return count
    }
    return countNodes(actions)
  }, [actions])

  // Measure exact content width and count rendered DOM action elements
  const measureTrack = useCallback(() => {
    if (trackRef.current) {
      const scrollW = trackRef.current.scrollWidth
      if (scrollW > 0) {
        setTrackWidth(scrollW)
      }
      const validElements = Array.from(trackRef.current.children).filter(
        (el) => el.tagName !== 'STYLE' && el.tagName !== 'SCRIPT' && !el.classList.contains('d-none')
      )
      setDomCount(validElements.length)
    }
  }, [])

  useEffect(() => {
    measureTrack()
    const timer = setTimeout(measureTrack, 100)
    return () => clearTimeout(timer)
  }, [measureTrack, actions])

  // Recalculate on window resize
  useEffect(() => {
    window.addEventListener('resize', measureTrack)
    return () => window.removeEventListener('resize', measureTrack)
  }, [measureTrack])

  const handleTriggerClick = (e) => {
    e.stopPropagation()
    if (isMobile) {
      setShowMobileModal(true)
    } else {
      measureTrack()
      setIsOpen((prev) => !prev)
    }
  }

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target) &&
        !e.target.closest('.dropdown-menu')
      ) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  const effectiveCount = domCount !== null ? domCount : actionCount

  // If no secondary actions are available, don't render an empty drawer
  if (!actions || effectiveCount === 0) {
    return null
  }

  // If there is only 1 action and alwaysDrawer is false, show it directly without the "More Actions" drawer
  if (effectiveCount === 1 && !alwaysDrawer) {
    return (
      <div className={`d-inline-flex align-items-center ${className}`}>
        {actions}
      </div>
    )
  }

  const isTriggerActive = !isMobile && isOpen

  return (
    <div
      ref={containerRef}
      className={`slide-drawer-wrapper ${isTriggerActive ? 'is-open' : ''} ${className}`}
    >
      <style>{`
        .slide-drawer-wrapper {
          position: relative;
          display: inline-flex;
          align-items: center;
          padding: 0;
          height: 34px;
          max-width: 100%;
          flex-shrink: 1;
          z-index: 10;
        }

        .slide-drawer-wrapper:focus-within,
        .slide-drawer-wrapper.is-open {
          z-index: 1020;
        }

        /* Seamless Dock Track: removes double-border around pill buttons so all buttons are perfectly parallel */
        .slide-dock-capsule {
          display: inline-flex;
          align-items: center;
          height: 34px;
          border-radius: 50rem;
          padding: 0;
          background: transparent;
          border: none;
          box-shadow: none;
          position: relative;
          max-width: 100%;
        }

        html[data-bs-theme="dark"] .slide-dock-capsule {
          background: transparent;
          border: none;
          box-shadow: none;
        }

        /* Expanding Inner Track - Smooth, balanced slide transition with scroll safety */
        .slide-track-viewport {
          overflow: hidden;
          display: flex;
          align-items: center;
          height: 34px;
          max-width: 100%;
          scrollbar-width: none;
          transition: width 0.4s cubic-bezier(0.16, 1, 0.3, 1),
                      opacity 0.28s ease;
          will-change: width, opacity;
        }

        .slide-track-viewport.is-open {
          overflow: visible !important;
        }

        .slide-track-viewport::-webkit-scrollbar {
          display: none;
        }

        .slide-track-content {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0 0.5rem 0 0;
          white-space: nowrap;
          height: 34px;
          flex-shrink: 0;
        }

        .slide-track-content > * {
          flex-shrink: 0 !important;
          white-space: nowrap !important;
        }

        /* Cascading Button Reveal Animation - Crisp, natural reveal */
        .slide-track-viewport.is-open .slide-track-content > * {
          animation: slideButtonCascade 0.45s cubic-bezier(0.16, 1, 0.3, 1) backwards;
        }
        .slide-track-viewport.is-open .slide-track-content > *:nth-child(1) { animation-delay: 0.04s; }
        .slide-track-viewport.is-open .slide-track-content > *:nth-child(2) { animation-delay: 0.08s; }
        .slide-track-viewport.is-open .slide-track-content > *:nth-child(3) { animation-delay: 0.12s; }
        .slide-track-viewport.is-open .slide-track-content > *:nth-child(4) { animation-delay: 0.16s; }
        .slide-track-viewport.is-open .slide-track-content > *:nth-child(5) { animation-delay: 0.20s; }

        @keyframes slideButtonCascade {
          from {
            opacity: 0;
            transform: translateX(14px) scale(0.95);
          }
          to {
            opacity: 1;
            transform: translateX(0) scale(1);
          }
        }

        /* Trigger Button */
        .slide-dock-trigger {
          border-radius: 50rem !important;
          height: 34px !important;
          padding: 0 13px;
          font-size: 12px;
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          flex-shrink: 0 !important;
          white-space: nowrap !important;
          transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
          user-select: none;
        }

        .slide-dock-trigger .trigger-icon {
          transition: transform 0.35s cubic-bezier(0.16, 1, 0.3, 1);
          flex-shrink: 0;
        }

        .slide-dock-trigger:hover .trigger-arrow {
          transform: translateX(-2px);
        }

        .trigger-arrow {
          transition: transform 0.3s ease;
          flex-shrink: 0;
        }

        .trigger-label {
          white-space: nowrap;
        }

        /* ── Responsive Styling ── */
        @media (max-width: 767.98px) {
          .slide-drawer-wrapper,
          .slide-dock-capsule,
          .slide-dock-trigger {
            height: 30px !important;
            min-height: 30px !important;
          }
          .slide-dock-trigger {
            padding: 0 9px;
            font-size: 0.74rem;
            gap: 4px;
          }
          .slide-dock-trigger .trigger-icon,
          .slide-dock-trigger .trigger-arrow {
            font-size: 13px;
          }
        }

        /* Mobile Action Modal Styling */
        .mobile-secondary-actions > * {
          width: 100% !important;
        }
        .mobile-secondary-actions .btn {
          width: 100% !important;
          height: 38px !important;
          min-height: 38px !important;
          font-size: 0.8125rem !important;
          display: inline-flex !important;
          align-items: center !important;
          justify-content: center !important;
          border-radius: 50rem !important;
          padding: 0.35rem 1rem !important;
          gap: 6px !important;
        }
        .mobile-secondary-actions .btn svg,
        .mobile-secondary-actions .btn i,
        .mobile-secondary-actions .btn .iconify {
          font-size: 16px !important;
          width: 16px !important;
          height: 16px !important;
        }
        .mobile-secondary-actions .dropdown {
          width: 100% !important;
        }
        .mobile-secondary-actions .dropdown-menu {
          width: 100% !important;
          border-radius: 12px !important;
        }
      `}</style>

      {/* Dock Shell */}
      <div className={`slide-dock-capsule ${isTriggerActive ? 'is-active' : ''}`}>
        {/* Animated Sliding Viewport (Desktop Only) */}
        {!isMobile && (
          <div
            className={`slide-track-viewport ${isOpen ? 'is-open' : ''}`}
            style={{
              width: isOpen ? `${trackWidth || 420}px` : '0px',
              opacity: isOpen ? 1 : 0,
              pointerEvents: isOpen ? 'auto' : 'none',
            }}
          >
            <div ref={trackRef} className="slide-track-content">
              {actions}
            </div>
          </div>
        )}

        {/* Dock Trigger & Toggle Button */}
        <Button
          variant={isTriggerActive ? 'primary' : 'outline-secondary'}
          className={`slide-dock-trigger ${isTriggerActive ? 'is-active text-white' : ''}`}
          onClick={handleTriggerClick}
          title={isMobile ? `Open ${label}` : (isOpen ? 'Click to collapse actions' : 'Click to view more actions')}
          aria-expanded={isMobile ? showMobileModal : isOpen}
        >
          <IconifyIcon
            icon={isTriggerActive ? 'solar:close-circle-bold' : 'solar:tuning-square-2-broken'}
            className={`fs-16 trigger-icon ${!isTriggerActive ? 'text-primary' : ''}`}
          />
          <span className="trigger-label">
            {!isMobile && isOpen ? closeLabel : label}
          </span>
          {(!isMobile ? !isOpen : true) && (
            <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-1.5 py-0 fs-10 rounded-pill ms-0.5">
              {effectiveCount}
            </span>
          )}
          <IconifyIcon
            icon={
              isMobile
                ? 'solar:alt-arrow-down-broken'
                : (isOpen ? 'solar:alt-arrow-right-broken' : 'solar:alt-arrow-left-broken')
            }
            className="fs-14 trigger-arrow ms-0.5"
          />
        </Button>
      </div>

      {/* Mobile Action Modal (mounted only when opened for SSR portal safety) */}
      {showMobileModal && (
        <Modal
          show={showMobileModal}
          onHide={() => setShowMobileModal(false)}
          centered
          size="sm"
          className="mobile-actions-modal"
        >
          <Modal.Header closeButton className="py-2.5 px-3">
            <Modal.Title className="fs-15 fw-semibold d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:tuning-square-2-broken" className="text-primary fs-18" />
              <span>{label}</span>
              {effectiveCount > 0 && (
                <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-1.5 py-0 fs-10 rounded-pill ms-0.5">
                  {effectiveCount}
                </span>
              )}
            </Modal.Title>
          </Modal.Header>
          <Modal.Body className="p-3">
            <div
              className="d-flex flex-column gap-2 mobile-secondary-actions"
              onClick={(e) => {
                // Auto-close modal for direct action buttons, keep open for dropdown toggle/menu interactions
                if (!e.target.closest('.dropdown-toggle') && !e.target.closest('.dropdown-menu')) {
                  setShowMobileModal(false)
                }
              }}
            >
              {actions}
            </div>
          </Modal.Body>
        </Modal>
      )}
    </div>
  )
}

export default SlideActionDrawer
