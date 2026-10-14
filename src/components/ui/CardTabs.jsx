'use client'

import React from 'react'
import { Nav, Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { guideAnchor } from '@/guidance/anchor'

/**
 * Reusable Card-Style Tab Navigation component.
 *
 * @param {Array} props.tabs - List of tab configurations:
 *   - {string} eventKey - Unique key for the tab pane
 *   - {string} [guideId] - page-guide anchor for the tab button (src/guidance/anchor.js)
 *   - {string} label - Display label
 *   - {string} icon - Iconify icon name
 *   - {number|string} [badge] - Optional badge number
 *   - {boolean} [visible] - Optional visibility condition
 * @param {string} props.activeKey - The currently active tab eventKey
 * @param {function} props.onSelect - Callback on tab selection
 */
const CardTabs = ({
  tabs = [],
  activeKey,
  onSelect,
  activeTab,
  onTabChange,
}) => {
  const currentKey = activeKey ?? activeTab
  const handleSelect = onSelect ?? onTabChange
  const visibleTabs = tabs.filter((t) => t.visible !== false)

  return (
    <>
      <Nav variant="tabs" className="custom-card-tabs">
        {visibleTabs.map((tab) => {
          const isActive = currentKey === tab.eventKey
          return (
            <Nav.Item key={tab.eventKey}>
              <Nav.Link
                eventKey={tab.eventKey}
                active={isActive}
                {...guideAnchor(tab.guideId)}
                onClick={(e) => {
                  e.preventDefault();
                  handleSelect?.(tab.eventKey);
                }}
                className={`custom-tab-link d-inline-flex align-items-center gap-2 px-3 py-2 fs-13 fw-semibold ${
                  isActive ? 'active-tab' : 'inactive-tab'
                }`}
              >
                {tab.icon && (
                  <IconifyIcon
                    icon={tab.icon}
                    className={`fs-16 ${isActive ? 'text-primary' : 'text-muted'}`}
                  />
                )}
                <span>{tab.label}</span>
                {tab.badge !== undefined && tab.badge !== null && (
                  <span
                    className={`tab-badge ms-1 ${
                      isActive ? 'tab-badge-active' : 'tab-badge-inactive'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </Nav.Link>
            </Nav.Item>
          )
        })}
      </Nav>

      <style jsx>{`
        :global(.custom-card-tabs) {
          border-bottom: 1px solid var(--bs-border-color, #dee2e6) !important;
          background-color: transparent;
          padding-left: 1.25rem;
          padding-right: 1.25rem;
          padding-top: 0.75rem;
          margin-bottom: 0;
          display: flex;
          gap: 0.25rem;
        }

        :global(.custom-tab-link) {
          border: 1px solid transparent !important;
          border-bottom: none !important;
          border-top-left-radius: 6px !important;
          border-top-right-radius: 6px !important;
          color: var(--bs-secondary-color, #7c8286) !important;
          background: transparent !important;
          margin-bottom: -1px;
          transition: all 0.15s ease-in-out;
        }

        :global(.custom-tab-link:hover) {
          color: var(--bs-body-color, #495057) !important;
          background-color: rgba(0, 0, 0, 0.02) !important;
        }

        :global(.custom-tab-link.active-tab) {
          color: var(--bs-primary) !important;
          background-color: var(--bs-card-bg, #ffffff) !important;
          border-color: var(--bs-border-color, #dee2e6) var(--bs-border-color, #dee2e6) transparent !important;
          border-bottom: 1px solid var(--bs-card-bg, #ffffff) !important;
          box-shadow: none !important;
        }

        /* Badge styles - Light Mode */
        :global(.tab-badge) {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-width: 20px;
          height: 18px;
          padding: 0 6px;
          font-size: 11px;
          font-weight: 600;
          line-height: 1;
          border-radius: 10px;
        }

        :global(.tab-badge-active) {
          background-color: var(--bs-primary, #4f46e5);
          color: #ffffff;
        }

        :global(.tab-badge-inactive) {
          background-color: rgba(100, 116, 139, 0.12);
          color: #64748b;
        }

        /* Dark Mode overrides */
        :global([data-bs-theme='dark'] .custom-card-tabs) {
          border-bottom: 1px solid var(--bs-border-color, #334155) !important;
        }

        :global([data-bs-theme='dark'] .custom-tab-link) {
          color: var(--bs-secondary-color, #94a3b8) !important;
        }

        :global([data-bs-theme='dark'] .custom-tab-link:hover) {
          color: #f1f5f9 !important;
          background-color: rgba(255, 255, 255, 0.04) !important;
        }

        :global([data-bs-theme='dark'] .custom-tab-link.active-tab) {
          color: #60a5fa !important;
          background-color: var(--bs-card-bg, #1e293b) !important;
          border-color: var(--bs-border-color, #334155) var(--bs-border-color, #334155) transparent !important;
          border-bottom: 1px solid var(--bs-card-bg, #1e293b) !important;
        }

        :global(.custom-tab-link.active-tab .text-primary) {
          color: var(--bs-primary) !important;
        }

        :global([data-bs-theme='dark'] .custom-tab-link.active-tab .text-primary) {
          color: #60a5fa !important;
        }

        :global([data-bs-theme='dark'] .tab-badge-active) {
          background-color: rgba(59, 130, 246, 0.25);
          color: #93c5fd;
          border: 1px solid rgba(59, 130, 246, 0.4);
        }

        :global([data-bs-theme='dark'] .tab-badge-inactive) {
          background-color: rgba(255, 255, 255, 0.08);
          color: #94a3b8;
          border: 1px solid rgba(255, 255, 255, 0.05);
        }
      `}</style>
    </>
  )
}

export default CardTabs
