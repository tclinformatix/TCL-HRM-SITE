'use client'

import React from 'react'
import { Nav } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppBadge from '@/components/ui/AppBadge'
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
      <Nav variant="tabs" className="custom-card-tabs flex-nowrap">
        {visibleTabs.map((tab) => {
          const isActive = currentKey === tab.eventKey
          return (
            <Nav.Item key={tab.eventKey} className="flex-shrink-0">
              <Nav.Link
                eventKey={tab.eventKey}
                active={isActive}
                {...guideAnchor(tab.guideId)}
                onClick={(e) => {
                  e.preventDefault();
                  handleSelect?.(tab.eventKey);
                }}
                className={`custom-tab-link d-inline-flex align-items-center gap-2 px-3 py-2 fs-13 fw-semibold text-nowrap ${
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
                {tab.badge !== undefined && tab.badge !== null && tab.badge !== '' && (
                  React.isValidElement(tab.badge) ? (
                    tab.badge
                  ) : (
                    <AppBadge
                      variant={tab.badgeVariant || (isActive ? 'primary' : 'secondary')}
                      size="sm"
                      pill
                      className="ms-1 font-monospace"
                    >
                      {tab.badge}
                    </AppBadge>
                  )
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
          padding-left: 0.75rem;
          padding-right: 0.75rem;
          padding-top: 0.625rem;
          margin-bottom: 0;
          display: flex;
          flex-wrap: nowrap !important;
          overflow-x: auto;
          overflow-y: hidden;
          scrollbar-width: none;
          gap: 0.25rem;
        }

        @media (min-width: 576px) {
          :global(.custom-card-tabs) {
            padding-left: 1.25rem;
            padding-right: 1.25rem;
            padding-top: 0.75rem;
          }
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
      `}</style>
    </>
  )
}

export default CardTabs
