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
      }, 500)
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
          padding: 0;
          height: 34px;
          max-width: 100%;
          flex-shrink: 1;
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
          overflow-x: auto;
          overflow-y: hidden;
          display: flex;
          align-items: center;
          height: 34px;
          max-width: 100%;
          -webkit-overflow-scrolling: touch;
          scrollbar-width: none;
          transition: width 0.5s cubic-bezier(0.16, 1, 0.3, 1),
                      opacity 0.32s ease;
          will-change: width, opacity;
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
          transition: transform 0.3s ease;
          flex-shrink: 0;
        }

        .trigger-label {
          white-space: nowrap;
        }

        /* ── Responsive Styling ── */
        @media (max-width: 768px) {
          .slide-track-content {
            gap: 0.35rem;
            padding: 0 0.35rem 0 0;
          }
          .slide-dock-trigger {
            padding: 0 10px;
            font-size: 11.5px;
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

        {/* Dock Trigger & Pin Toggle Button */}
        <Button
          variant={isPinned ? 'primary' : isOpen ? 'soft-primary' : 'outline-secondary'}
          className={`slide-dock-trigger ${isPinned ? 'is-pinned text-white' : isOpen ? 'text-primary' : ''}`}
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
