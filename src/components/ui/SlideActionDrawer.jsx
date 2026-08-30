'use client'

import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import { Button } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * SlideActionDrawer
 * 
 * An ultra-smooth, responsive action dock that expands horizontally from right to left
 * on hover or click. Labeled "More Actions" by default.
 * Designed for secondary actions (Audit History, Sync, Export, etc.), while essential actions
 * like Reset and Create remain directly visible in their proper semantic locations.
 */
const SlideActionDrawer = ({
  actions = null,
  totalActionsCount = 4,
  label = 'More Actions',
  closeLabel = 'Close',
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const [isPinned, setIsPinned] = useState(false)
  const [trackWidth, setTrackWidth] = useState(0)

  const closeTimerRef = useRef(null)
  const containerRef = useRef(null)
  const trackRef = useRef(null)

  // Dynamically count valid action children
  const actionCount = useMemo(() => {
    let count = 0
    React.Children.forEach(actions, (child) => {
      if (!child) return
      if (child.type === React.Fragment) {
        React.Children.forEach(child.props?.children, (nested) => {
          if (nested) count++
        })
      } else {
        count++
      }
    })
    return count || totalActionsCount
  }, [actions, totalActionsCount])

  // Measure exact content width for physically accurate 60fps spring transition
  const measureTrack = useCallback(() => {
    if (trackRef.current) {
      const scrollW = trackRef.current.scrollWidth
      if (scrollW > 0) {
        setTrackWidth(scrollW)
      }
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

  const handleMouseEnter = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
    measureTrack()
    setIsOpen(true)
  }, [measureTrack])

  const handleMouseLeave = useCallback(() => {
    if (!isPinned) {
      closeTimerRef.current = setTimeout(() => {
        setIsOpen(false)
      }, 380)
    }
  }, [isPinned])

  const handleTriggerClick = (e) => {
    e.stopPropagation()
    measureTrack()
    if (isPinned) {
      setIsPinned(false)
      setIsOpen(false)
    } else {
      setIsPinned(true)
      setIsOpen(true)
    }
  }

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsPinned(false)
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current)
    }
  }, [])

  // If no secondary actions are available, don't render an empty drawer
  if (!actions || actionCount === 0) {
    return null
  }

  return (
    <div
      ref={containerRef}
      className={`slide-drawer-wrapper ${className}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <style>{`
        .slide-drawer-wrapper {
          position: relative;
          display: inline-flex;
          align-items: center;
          padding: 2px 0;
          max-width: 100%;
        }

        /* Unified Dock Capsule */
        .slide-dock-capsule {
          display: inline-flex;
          align-items: center;
          background: var(--bs-card-bg, #ffffff);
          border: 1px solid var(--bs-border-color-translucent, rgba(148, 163, 184, 0.22));
          box-shadow: 0 3px 14px rgba(0, 0, 0, 0.05);
          border-radius: 50rem;
          padding: 3px 4px;
          transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
          position: relative;
          max-width: 100%;
        }

        html[data-bs-theme="dark"] .slide-dock-capsule {
          background: linear-gradient(135deg, rgba(30, 41, 59, 0.8) 0%, rgba(15, 23, 42, 0.85) 100%);
          border-color: rgba(255, 255, 255, 0.12);
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.35);
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
        }

        .slide-dock-capsule:hover,
        .slide-dock-capsule.is-active {
          border-color: rgba(var(--bs-primary-rgb), 0.45);
          box-shadow: 0 5px 20px rgba(var(--bs-primary-rgb), 0.14);
        }

        /* Expanding Inner Track */
        .slide-track-viewport {
          overflow: hidden;
          display: flex;
          align-items: center;
          transition: width 0.36s cubic-bezier(0.16, 1, 0.3, 1),
                      opacity 0.22s ease;
          will-change: width, opacity;
        }

        .slide-track-content {
          display: inline-flex;
          align-items: center;
          gap: 0.45rem;
          padding: 0 0.45rem 0 0.35rem;
          white-space: nowrap;
        }

        /* Cascading Button Reveal Animation */
        .slide-track-viewport.is-open .slide-track-content > * {
          animation: slideButtonCascade 0.3s cubic-bezier(0.16, 1, 0.3, 1) backwards;
        }
        .slide-track-viewport.is-open .slide-track-content > *:nth-child(1) { animation-delay: 0.02s; }
        .slide-track-viewport.is-open .slide-track-content > *:nth-child(2) { animation-delay: 0.05s; }
        .slide-track-viewport.is-open .slide-track-content > *:nth-child(3) { animation-delay: 0.08s; }
        .slide-track-viewport.is-open .slide-track-content > *:nth-child(4) { animation-delay: 0.11s; }
        .slide-track-viewport.is-open .slide-track-content > *:nth-child(5) { animation-delay: 0.14s; }

        @keyframes slideButtonCascade {
          from {
            opacity: 0;
            transform: translateX(12px) scale(0.96);
          }
          to {
            opacity: 1;
            transform: translateX(0) scale(1);
          }
        }

        /* Vertical Divider between actions and trigger */
        .slide-dock-divider {
          width: 1px;
          height: 18px;
          background: var(--bs-border-color-translucent, rgba(148, 163, 184, 0.25));
          margin: 0 2px 0 0;
          transition: opacity 0.2s ease;
        }

        /* Trigger Button */
        .slide-dock-trigger {
          border-radius: 50rem !important;
          height: 32px;
          padding: 0 11px;
          font-size: 12px;
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
          user-select: none;
          border: none;
        }

        .slide-dock-trigger .trigger-icon {
          transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .slide-dock-trigger.is-pinned .trigger-icon {
          transform: rotate(90deg);
        }

        .slide-dock-trigger:hover .trigger-arrow {
          transform: translateX(-2px);
        }
        .slide-dock-trigger.is-pinned:hover .trigger-arrow {
          transform: translateX(2px);
        }

        .trigger-arrow {
          transition: transform 0.25s ease;
        }

        /* ── Responsive Styling ── */
        @media (max-width: 768px) {
          .slide-dock-capsule {
            max-width: 100%;
          }
          .slide-track-viewport {
            max-width: calc(100vw - 120px) !important;
            overflow-x: auto !important;
            -webkit-overflow-scrolling: touch;
            scrollbar-width: none;
          }
          .slide-track-viewport::-webkit-scrollbar {
            display: none;
          }
          .slide-track-content {
            gap: 0.35rem;
            padding: 0 0.35rem;
          }
          .slide-dock-trigger {
            padding: 0 9px;
            font-size: 11.5px;
          }
        }

        @media (max-width: 480px) {
          .slide-track-viewport {
            max-width: calc(100vw - 90px) !important;
          }
          .slide-dock-trigger span.trigger-label {
            display: none;
          }
        }
      `}</style>

      {/* Dock Shell */}
      <div className={`slide-dock-capsule ${isOpen ? 'is-active' : ''}`}>
        {/* Animated Sliding Viewport */}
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

        {/* Divider visible only when open */}
        {isOpen && <div className="slide-dock-divider" />}

        {/* Dock Trigger & Pin Toggle Button */}
        <Button
          variant={isPinned ? 'primary' : isOpen ? 'soft-primary' : 'link'}
          className={`slide-dock-trigger ${isPinned ? 'is-pinned text-white' : isOpen ? 'text-primary' : 'text-body text-decoration-none'}`}
          onClick={handleTriggerClick}
          title={isPinned ? 'Click to collapse actions' : 'Click to pin open / Hover to view actions'}
          aria-expanded={isOpen}
        >
          <IconifyIcon
            icon={isPinned ? 'solar:close-circle-bold' : 'solar:tuning-square-2-broken'}
            className={`fs-16 trigger-icon ${!isPinned && !isOpen ? 'text-primary' : ''}`}
          />
          <span className="trigger-label">
            {isPinned ? closeLabel : label}
          </span>
          {!isOpen && (
            <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-1.5 py-0 fs-10 rounded-pill ms-0.5">
              {actionCount}
            </span>
          )}
          <IconifyIcon
            icon={isOpen ? 'solar:alt-arrow-right-broken' : 'solar:alt-arrow-left-broken'}
            className="fs-14 trigger-arrow ms-0.5"
          />
        </Button>
      </div>
    </div>
  )
}

export default SlideActionDrawer
