'use client'

import React from 'react'
import { Nav, Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * Reusable Card-Style Tab Navigation component.
 *
 * @param {Array} props.tabs - List of tab configurations:
 *   - {string} eventKey - Unique key for the tab pane
 *   - {string} label - Display label
 *   - {string} icon - Iconify icon name
 *   - {number|string} [badge] - Optional badge number
 *   - {boolean} [visible] - Optional visibility condition
 * @param {string} props.activeKey - The currently active tab eventKey
 * @param {function} props.onSelect - Callback on tab selection
 * @param {string} [props.className] - Optional additional class name for the nav
 * @param {boolean} [props.flush] - Remove left/right/top padding for flush alignment
 */
const CardTabs = ({ tabs = [], activeKey, onSelect, className = '', flush = false }) => {
  const visibleTabs = tabs.filter((t) => t.visible !== false)

  return (
    <>
      <Nav variant="tabs" className={`custom-card-tabs ${flush ? 'flush-tabs' : ''} ${className}`.trim()}>
        {visibleTabs.map((tab) => {
          const isActive = activeKey === tab.eventKey
          return (
            <Nav.Item key={tab.eventKey}>
              <Nav.Link
                eventKey={tab.eventKey}
                active={isActive}
                onClick={(e) => {
                  e.preventDefault();
                  onSelect?.(tab.eventKey);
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
                  <Badge
                    bg={isActive ? 'primary' : 'secondary'}
                    className={`ms-1 rounded-pill px-2 py-0.5 fs-10 ${
                      isActive ? 'bg-primary text-white' : 'bg-secondary-subtle text-dark'
                    }`}
                  >
                    {tab.badge}
                  </Badge>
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

        :global(.custom-card-tabs.flush-tabs) {
          padding-left: 0 !important;
          padding-right: 0 !important;
          padding-top: 0 !important;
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

        :global([data-bs-theme='dark'] .custom-tab-link.active-tab) {
          background-color: var(--bs-secondary-bg, #1c252e) !important;
          border-bottom: 1px solid var(--bs-secondary-bg, #1c252e) !important;
        }

        :global(.custom-tab-link.active-tab .text-primary) {
          color: var(--bs-primary) !important;
        }
      `}</style>
    </>
  )
}

export default CardTabs
