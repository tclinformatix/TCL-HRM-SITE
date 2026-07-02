import React, { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { Badge, Card, CardBody, CardHeader } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const FilterBadge = ({ filter, onRemoveFilter }) => (
  <Badge bg="light" text="dark" className="d-inline-flex align-items-center gap-1 border fw-normal py-1 px-2">
    {filter.label}: {filter.value}
    <IconifyIcon
      icon="solar:close-circle-bold"
      className="fs-14 text-secondary"
      role="button"
      aria-label={`Clear ${filter.label} filter`}
      onClick={() => onRemoveFilter?.(filter.key)}
    />
  </Badge>
)

/**
 * FilterContainer standardizes the card outer shell and header for all filter panels in the ERP.
 * It is collapsible by default; when collapsed, any `appliedFilters` passed in are shown as
 * removable badges - inline next to the title when there's room, otherwise on their own row.
 *
 * @param {Object} props
 * @param {React.ReactNode} props.children - The actual form fields/rows and action buttons
 * @param {number} props.activeFilterCount - Optional number of active filters to show in a Badge
 * @param {boolean} props.collapsible - Whether the panel can be collapsed (default true)
 * @param {boolean} props.defaultCollapsed - Initial collapsed state (default false)
 * @param {Array<{key: string, label: string, value: string}>} props.appliedFilters - Optional list of active filters shown as badges when collapsed
 * @param {(key: string) => void} props.onRemoveFilter - Called with the filter key when a badge's clear button is clicked
 */
const FilterContainer = ({
  children,
  activeFilterCount = 0,
  collapsible = true,
  defaultCollapsed = false,
  appliedFilters = [],
  onRemoveFilter,
}) => {
  const [collapsed, setCollapsed] = useState(defaultCollapsed)
  const isCollapsed = collapsible && collapsed
  const showBadges = isCollapsed && appliedFilters.length > 0

  const headerRowRef = useRef(null)
  const titleRef = useRef(null)
  const actionsRef = useRef(null)
  const measureRef = useRef(null)
  const [badgesInline, setBadgesInline] = useState(false)

  const recalcBadgePlacement = useCallback(() => {
    const headerEl = headerRowRef.current
    const titleEl = titleRef.current
    const actionsEl = actionsRef.current
    const measureEl = measureRef.current
    if (!headerEl || !titleEl || !actionsEl || !measureEl) return
    const gaps = 16 // two 8px gaps between the three header row items
    const available = headerEl.clientWidth - titleEl.offsetWidth - actionsEl.offsetWidth - gaps
    setBadgesInline(measureEl.scrollWidth <= available)
  }, [])

  useLayoutEffect(() => {
    if (!showBadges) return
    recalcBadgePlacement()
  }, [showBadges, appliedFilters, recalcBadgePlacement])

  useLayoutEffect(() => {
    const el = headerRowRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => recalcBadgePlacement())
    observer.observe(el)
    return () => observer.disconnect()
  }, [recalcBadgePlacement])

  return (
    <Card
      className="mb-3 border"
      style={{
        position: 'sticky',
        top: 'calc(var(--bs-topbar-height, 90px) + 1.25rem)',
        zIndex: 990,
      }}
    >
      <CardHeader className="py-2 border-bottom">
        <div ref={headerRowRef} className="d-flex align-items-center justify-content-between gap-2">
          <span ref={titleRef} className="fw-medium d-flex align-items-center gap-2 flex-shrink-0">
            <IconifyIcon icon="solar:filter-broken" className="fs-16" />
            Filters
            {activeFilterCount > 0 && (
              <Badge bg="primary" pill>
                {activeFilterCount}
              </Badge>
            )}
          </span>

          {showBadges && badgesInline && (
            <div className="d-flex align-items-center gap-1 flex-grow-1 overflow-hidden" style={{ minWidth: 0, whiteSpace: 'nowrap' }}>
              {appliedFilters.map((filter) => (
                <FilterBadge key={filter.key} filter={filter} onRemoveFilter={onRemoveFilter} />
              ))}
            </div>
          )}

          {collapsible && (
            <button
              ref={actionsRef}
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              className="btn btn-sm btn-link p-0 text-muted shadow-none flex-shrink-0"
              aria-label={isCollapsed ? 'Expand filters' : 'Collapse filters'}
              aria-expanded={!isCollapsed}
            >
              <IconifyIcon
                icon="solar:alt-arrow-down-broken"
                className="fs-18"
                style={{
                  display: 'inline-block',
                  transition: 'transform 0.2s ease',
                  transform: isCollapsed ? 'rotate(0deg)' : 'rotate(180deg)',
                }}
              />
            </button>
          )}
        </div>

        {/* Hidden clone used only to measure the badges' natural (nowrap) width */}
        {showBadges && (
          <div
            ref={measureRef}
            aria-hidden="true"
            className="d-flex align-items-center gap-1"
            style={{ position: 'fixed', top: -9999, left: -9999, whiteSpace: 'nowrap', visibility: 'hidden', pointerEvents: 'none' }}
          >
            {appliedFilters.map((filter) => (
              <FilterBadge key={filter.key} filter={filter} onRemoveFilter={onRemoveFilter} />
            ))}
          </div>
        )}

        <div
          style={{
            display: 'grid',
            gridTemplateRows: showBadges && !badgesInline ? '1fr' : '0fr',
            transition: 'grid-template-rows 0.2s ease',
          }}
        >
          <div style={{ overflow: 'hidden', minHeight: 0 }}>
            <div className="d-flex flex-wrap gap-1 pt-2">
              {appliedFilters.map((filter) => (
                <FilterBadge key={filter.key} filter={filter} onRemoveFilter={onRemoveFilter} />
              ))}
            </div>
          </div>
        </div>
      </CardHeader>

      <div
        style={{
          display: 'grid',
          gridTemplateRows: isCollapsed ? '0fr' : '1fr',
          transition: 'grid-template-rows 0.25s ease',
        }}
      >
        <div style={{ overflow: 'hidden', minHeight: 0 }}>
          <CardBody className="py-2">{children}</CardBody>
        </div>
      </div>
    </Card>
  )
}

export default FilterContainer
