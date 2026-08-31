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

  // Dynamically count valid action children (recursively unwrapping fragments)
  const actionCount = useMemo(() => {
    const countNodes = (nodes) => {
      let count = 0
      React.Children.forEach(nodes, (child) => {
        if (!child) return
        if (child.type === React.Fragment) {
          count += countNodes(child.props?.children)
        } else {
          count++
        }
      })
      return count
    }
    return countNodes(actions)
  }, [actions])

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

  // If there is only 1 action, show it directly without the "More Actions" drawer
  if (actionCount === 1) {
    return (
      <div className={`d-inline-flex align-items-center ${className}`}>
        {actions}
      </div>
    )
  }

  return (
    <div
      ref={containerRef}
      className={`slide-drawer-wrapper ${isOpen ? 'is-open' : ''} ${className}`}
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

        /* Expanding Inner Track */
        .slide-track-viewport {
          overflow: hidden;
          display: flex;
          align-items: center;
          height: 34px;
          transition: width 0.36s cubic-bezier(0.16, 1, 0.3, 1),
                      opacity 0.22s ease;
          will-change: width, opacity;
        }

        .slide-track-viewport.is-open {
          overflow: visible;
        }

        .slide-track-content {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0 0.5rem 0 0;
          white-space: nowrap;
          height: 34px;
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
          transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
          user-select: none;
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
