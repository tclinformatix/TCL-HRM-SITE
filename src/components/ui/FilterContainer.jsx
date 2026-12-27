'use client'

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Badge, Card, CardBody, CardHeader } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import ResetButton from '@/components/ui/buttons/ResetButton'

const FilterBadge = ({ filter, onRemoveFilter }) => (
  <Badge
    bg="secondary-subtle"
    className="d-inline-flex align-items-center gap-1.5 border text-body fw-normal py-1 px-2"
    style={{ maxWidth: '100%' }}
    onClick={(e) => e.stopPropagation()}
  >
    <span className="text-truncate" style={{ maxWidth: '210px' }}>
      <span className="text-muted">{filter.label}:</span> {filter.value}
    </span>
    {onRemoveFilter && filter.removable !== false && (
      <IconifyIcon
        icon="solar:close-circle-bold"
        className="fs-14 text-secondary flex-shrink-0"
        role="button"
        aria-label={`Clear ${filter.label} filter`}
        onClick={(e) => {
          e.stopPropagation()
          onRemoveFilter?.(filter.key)
        }}
      />
    )}
  </Badge>
)

/**
 * FilterContainer standardizes the card outer shell and header for all filter panels in the ERP.
 * It is collapsible by default; when collapsed, any `appliedFilters` passed in are shown as
 * removable badges - inline next to the title when there's room, otherwise on their own row.
 * Action buttons (like Reset, Audit History, Create, Bulk Actions) are automatically placed
 * outside the collapsible card with a transparent background so they remain accessible when collapsed.
 *
 * @param {Object} props
 * @param {React.ReactNode} props.children - The actual form fields/rows and action buttons
 * @param {React.ReactNode} [props.actions] - Optional explicit uncollapsed action buttons/row
 * @param {boolean} [props.extractActions=true] - Whether to auto-detect action buttons in children and render outside the collapsible card
 * @param {boolean} [props.stickyActions=false] - Whether the action row should stick alongside the card when scrolling
 * @param {number} [props.activeFilterCount] - Optional number of active filters to show in a Badge
 * @param {boolean} [props.collapsible] - Whether the panel can be collapsed (default true)
 * @param {boolean} [props.defaultCollapsed] - Initial collapsed state (default false)
 * @param {Array<{key: string, label: string, value: string}>} [props.appliedFilters] - Optional list of active filters shown as badges when collapsed
 * @param {(key: string) => void} [props.onRemoveFilter] - Called with the filter key when a badge's clear button is clicked
 * @param {string} [props.stickyFillerBackground] - Override for the sticky gap-cover color; by default it's auto-detected from the nearest ancestor with an opaque background
 * @param {boolean} [props.sticky] - Whether the panel sticks to the topbar while scrolling (default true)
 * @param {boolean} [props.autoHideEmptyFilters=true] - Suppresses filter card when only a single company (or no filter) exists, rendering only action buttons
 * @param {boolean} [props.forceRender=false] - Force renders filter card regardless of filter controls count
 */
const hasActionableFilterControl = (nodes) => {
  let foundActionable = false

  const inspect = (node) => {
    if (foundActionable || !node) return
    if (Array.isArray(node)) {
      node.forEach(inspect)
      return
    }
    if (!React.isValidElement(node)) return

    const type = node.type
    const typeName = typeof type === 'string' ? type : (type?.displayName || type?.name || '')

    // Check if node is a company-scoped GlobalDropdown or CompanySelector
    const isCompanyField =
      typeName === 'CompanySelector' ||
      (typeName === 'GlobalDropdown' &&
        (node.props?.type === 'company' || node.props?.name === 'company')) ||
      Boolean(node.props?.['data-company-filter'])

    if (isCompanyField) {
      const options = node.props?.options
      // If company options has 2 or more choices, it's an actionable filter!
      if (Array.isArray(options) && options.length > 1) {
        foundActionable = true
      }
      // If options <= 1, it provides no user filtering choices; do not mark actionable.
      return
    }

    // Pass-through layout wrappers: inspect their children
    const isLayoutWrapper =
      type === React.Fragment ||
      type === 'div' ||
      type === 'span' ||
      typeName === 'Row' ||
      typeName === 'Col'

    if (isLayoutWrapper) {
      React.Children.forEach(node.props?.children, inspect)
      return
    }

    // Ignore known non-filter nodes (such as status badges, icons, text, action buttons)
    const isKnownNonFilter =
      typeName === 'FilterActionButtons' ||
      typeName === 'Badge' ||
      typeName === 'IconifyIcon' ||
      typeName === 'AppButton' ||
      typeName === 'HistoryButton' ||
      typeName === 'ResetButton' ||
      Boolean(node.props?.['data-filter-actions']) ||
      Boolean(node.props?.['data-filter-actions-row'])

    if (isKnownNonFilter) {
      return
    }

    // Any other element (e.g. GlobalDropdown, UniversalSearchableDropdown, Form.Control,
    // UniversalDatePicker, custom filter fields) is considered an actionable filter control.
    foundActionable = true
  }

  React.Children.forEach(nodes, inspect)
  return foundActionable
}

const FilterContainer = ({
  children,
  actions,
  extractActions = true,
  stickyActions = false,
  activeFilterCount = 0,
  collapsible = true,
  defaultCollapsed = true,
  appliedFilters = [],
  onRemoveFilter,
  onClearFilters,
  stickyFillerBackground,
  sticky = true,
  autoHideEmptyFilters = true,
  forceRender = false,
}) => {
  const [collapsed, setCollapsed] = useState(defaultCollapsed)
  const [transitioning, setTransitioning] = useState(false)

  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 992) {
      setCollapsed(true)
    }
  }, [])
  const isCollapsed = collapsible && collapsed
  const showBadges = isCollapsed && appliedFilters.length > 0

  const wrapperRef = useRef(null)
  const headerRowRef = useRef(null)
  const titleRef = useRef(null)
  const actionsRef = useRef(null)
  const measureRef = useRef(null)
  const [badgesInline, setBadgesInline] = useState(false)
  const [detectedBg, setDetectedBg] = useState(null)

  // Separate filter form controls and action buttons so actions remain uncollapsed with transparent background
  const { filterChildren, actionElements } = useMemo(() => {
    if (actions) {
      return { filterChildren: children, actionElements: actions }
    }

    if (!extractActions) {
      return { filterChildren: children, actionElements: null }
    }

    const flatten = (nodes) => {
      const flat = []
      React.Children.forEach(nodes, (child) => {
        if (!child) return
        if (child.type === React.Fragment) {
          flat.push(...flatten(child.props.children))
        } else {
          flat.push(child)
        }
      })
      return flat
    }

    const isActionNode = (node) => {
      if (!React.isValidElement(node)) return false
      const type = node.type
      const typeName = typeof type === 'string' ? type : (type?.displayName || type?.name || '')

      if (
        typeName === 'FilterActionButtons' ||
        typeName === 'ResetButton' ||
        typeName === 'HistoryButton' ||
        Boolean(node.props?.['data-filter-actions']) ||
        Boolean(node.props?.['data-filter-actions-row'])
      ) {
        return true
      }
      let containsAction = false
      React.Children.forEach(node.props?.children, (nested) => {
        if (isActionNode(nested)) {
          containsAction = true
        }
      })
      return containsAction
    }

    const filters = []
    const acts = []

    flatten(children).forEach((child) => {
      if (isActionNode(child)) {
        acts.push(child)
      } else {
        filters.push(child)
      }
    })

    return {
      filterChildren: filters,
      actionElements: acts.length > 0 ? acts : null,
    }
  }, [children, actions, extractActions])

  const hasActionableFilters = useMemo(() => {
    if (forceRender || !autoHideEmptyFilters) return true
    if (activeFilterCount > 0 || (appliedFilters && appliedFilters.length > 0)) return true
    return hasActionableFilterControl(filterChildren)
  }, [forceRender, autoHideEmptyFilters, activeFilterCount, appliedFilters, filterChildren])

  const renderedActions = useMemo(() => {
    if (!actionElements) return null
    return (
      <div className={`w-100 bg-transparent ${hasActionableFilters ? 'mt-2' : 'mt-1'} mb-3 pb-1 filter-container-actions`}>
        {React.Children.map(actionElements, (node, idx) => {
          if (!React.isValidElement(node)) return node
          // Clean existing top margin classes on the action node so the gap below the card remains unified
          const currentClass = node.props.className || ''
          const cleanedClass = currentClass.replace(/\bmt-[0-5]\b/g, '').trim()
          return React.cloneElement(node, {
            key: node.key || `filter-action-${idx}`,
            className: cleanedClass || undefined,
          })
        })}
      </div>
    )
  }, [actionElements, hasActionableFilters])

  const detectAncestorBackground = useCallback(() => {
    let el = wrapperRef.current?.parentElement
    while (el && el !== document.body) {
      const { backgroundColor } = getComputedStyle(el)
      const isTransparent = !backgroundColor || backgroundColor === 'transparent' || /rgba?\(0,\s*0,\s*0,\s*0\)/.test(backgroundColor)
      if (!isTransparent) {
        setDetectedBg(backgroundColor)
        return
      }
      el = el.parentElement
    }
    setDetectedBg(null)
  }, [])

  useLayoutEffect(() => {
    if (stickyFillerBackground) return
    detectAncestorBackground()
  }, [stickyFillerBackground, detectAncestorBackground])

  useLayoutEffect(() => {
    if (stickyFillerBackground || typeof MutationObserver === 'undefined') return
    const observer = new MutationObserver(detectAncestorBackground)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-bs-theme'] })
    return () => observer.disconnect()
  }, [stickyFillerBackground, detectAncestorBackground])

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

  if (!hasActionableFilters) {
    return renderedActions
  }

  return (
    <div className="w-100">
      <div
        ref={wrapperRef}
        className="w-100"
        style={sticky ? { position: 'sticky', top: 'var(--bs-topbar-height, 90px)', zIndex: 990 } : undefined}
      >
        {/* Opaque cover for the gap between the topbar and the card so scrolling content underneath doesn't show through */}
        {sticky && (
          <div style={{ height: '1.25rem', background: stickyFillerBackground || detectedBg || 'var(--bs-body-bg)' }} />
        )}
        <Card className={actionElements ? 'mb-0 border' : 'mb-3 border'}>
          <CardHeader
            className={`py-2 border-bottom ${collapsible ? 'cursor-pointer select-none' : ''}`}
            onClick={
              collapsible
                ? () => {
                    setTransitioning(true)
                    setCollapsed((prev) => !prev)
                  }
                : undefined
            }
          >
            <div ref={headerRowRef} className="d-flex align-items-center justify-content-between gap-2">
              <span ref={titleRef} className="fw-medium d-flex align-items-center gap-2 flex-shrink-0">
                <IconifyIcon icon="solar:filter-broken" className="fs-16" />
                Filters
                {activeFilterCount > 0 && (
                  <span className="filter-active-count-badge">
                    {activeFilterCount}
                  </span>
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
                <span
                  ref={actionsRef}
                  className="text-muted flex-shrink-0"
                  aria-label={isCollapsed ? 'Expand filters' : 'Collapse filters'}
                  aria-expanded={!isCollapsed}
                >
                  <IconifyIcon
                    icon="solar:alt-arrow-down-broken"
                    className="fs-18"
                    style={{
                      display: 'inline-block',
                      transition: 'transform 0.35s cubic-bezier(0.4, 0, 0.2, 1)',
                      transform: isCollapsed ? 'rotate(0deg)' : 'rotate(180deg)',
                    }}
                  />
                </span>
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
                transition: 'grid-template-rows 0.35s cubic-bezier(0.4, 0, 0.2, 1)',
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
            onTransitionEnd={(e) => {
              if (e.propertyName === 'grid-template-rows') {
                setTransitioning(false)
              }
            }}
            style={{
              display: 'grid',
              gridTemplateRows: isCollapsed ? '0fr' : '1fr',
              opacity: isCollapsed ? 0 : 1,
              transition: 'grid-template-rows 0.35s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.25s ease',
              minWidth: 0,
            }}
          >
            <div style={{ overflow: (isCollapsed || transitioning) ? 'hidden' : 'visible', minHeight: 0, minWidth: 0 }}>
              <CardBody className="p-2 p-sm-3 py-2">
                {filterChildren}
              </CardBody>
            </div>
          </div>
        </Card>

        {stickyActions && renderedActions}
      </div>

      {!stickyActions && renderedActions}
    </div>
  )
}

export default FilterContainer

