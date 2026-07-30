'use client'

import { useState, useMemo, useRef, useEffect } from 'react'
import { Form, Badge, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * SearchableCheckboxList
 *
 * A reusable component to render a searchable, scrollable checkbox list
 * that groups selected items at the top when not searching.
 */
const SearchableCheckboxList = ({
  // Array of { id, name, subtitle, badgeText?, badgeTitle?, badgeVariant?, pills? }
  //   pills: [{ text, title?, variant? }] — small tags shown on the meta row
  items = [],
  selectedIds = [], // Array of string IDs
  onToggle, // Callback function (id) => void
  onSelectAll, // Callback function (ids, select) => void
  onSearchChange = null, // Optional callback function (searchText) => void
  placeholder = 'Search...',
  maxHeight = '280px',
  disabled = false,
  label = '',
  required = false,
  emptyText = 'No options available',
  labelText = '',
  // Set false to hide the raw `ID: …` badge (a UUID is noise for vendor pickers;
  // an employee ID is meaningful, so this defaults to the existing behaviour).
  showIdBadge = true,
  // Rows need more room when they carry pills.
  gridMinWidth = '260px',
  hasMore = false,
  onLoadMore = null,
  loadMoreLoading = false,
}) => {
  const [search, setSearch] = useState('')
  const searchTimerRef = useRef(null)

  useEffect(() => {
    return () => {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current)
    }
  }, [])

  const filteredItems = useMemo(() => {
    const q = search.toLowerCase()
    return items.filter(
      (item) =>
        String(item.name || '').toLowerCase().includes(q) ||
        String(item.subtitle || '').toLowerCase().includes(q) ||
        String(item.badgeText || '').toLowerCase().includes(q) ||
        // so searching "cement" surfaces vendors who can deliver cement
        (item.pills || []).some((p) => String(p.text || '').toLowerCase().includes(q)) ||
        String(item.id || '').toLowerCase().includes(q)
    )
  }, [items, search])

  const gridStyle = useMemo(
    () => ({ gridTemplateColumns: `repeat(auto-fill, minmax(${gridMinWidth}, 1fr))` }),
    [gridMinWidth],
  )

  const selectedList = useMemo(() => {
    return filteredItems.filter((item) => selectedIds.includes(String(item.id)))
  }, [filteredItems, selectedIds])

  const unselectedList = useMemo(() => {
    return filteredItems.filter((item) => !selectedIds.includes(String(item.id)))
  }, [filteredItems, selectedIds])

  const showGroups = selectedIds.length > 0 && !search

  const allFilteredSelected = useMemo(() => {
    return filteredItems.length > 0 && filteredItems.every((item) => selectedIds.includes(String(item.id)))
  }, [filteredItems, selectedIds])

  const noneFilteredSelected = useMemo(() => {
    return filteredItems.every((item) => !selectedIds.includes(String(item.id)))
  }, [filteredItems, selectedIds])

  const formatId = (id) => {
    const idStr = String(id)
    // If it's a UUID (length 36, contains hyphens)
    if (idStr.length === 36 && idStr.includes('-')) {
      return `${idStr.substring(0, 8)}...`
    }
    return idStr
  }

  const handleBulkSelect = (select) => {
    if (disabled) return
    const targetIds = filteredItems.map((item) => String(item.id))
    if (onSelectAll) {
      onSelectAll(targetIds, select)
    } else {
      // Fallback: update individual items
      targetIds.forEach((id) => {
        const isSelected = selectedIds.includes(id)
        if (select !== isSelected) {
          onToggle(id)
        }
      })
    }
  }

  const renderItem = (item, isSelected) => {
    const formattedId = formatId(item.id)
    return (
      <div
        key={item.id}
        onClick={() => !disabled && onToggle(item.id)}
        className={`d-flex align-items-center justify-content-between p-2 rounded list-item-interactive ${isSelected ? 'item-selected' : ''
          }`}
        style={{
          cursor: disabled ? 'not-allowed' : 'pointer',
          transition: 'all 0.15s ease-in-out',
        }}
      >
        <div className="d-flex align-items-center gap-3 overflow-hidden w-100">
          <div className="flex-shrink-0 d-flex align-items-center">
            {isSelected ? (
              <IconifyIcon icon="solar:check-square-bold" className="text-primary fs-18 animate-scale-in" />
            ) : (
              <div className="checkbox-outline-custom" />
            )}
          </div>
          <div className="overflow-hidden user-select-none flex-grow-1">
            <div className={`fw-semibold fs-13 text-truncate mb-0.5 ${isSelected ? 'text-primary' : 'text-dark'}`}>
              {item.name}
            </div>
            <div className="text-muted d-flex align-items-center gap-2 flex-wrap fs-11">
              {(item.badgeText || showIdBadge) && (
                <span
                  className={`item-id-badge${item.badgeVariant ? ` badge-variant-${item.badgeVariant}` : ''}`}
                  title={item.badgeTitle || (showIdBadge ? String(item.id) : item.badgeText)}
                >
                  {item.badgeText || `ID: ${formattedId}`}
                </span>
              )}
              {item.subtitle && (
                <>
                  <span className="text-muted-50 fs-10">•</span>
                  <span className="text-truncate fw-medium text-muted-60" style={{ maxWidth: '240px' }}>
                    {item.subtitle}
                  </span>
                </>
              )}
              {(item.pills || []).map((pill, i) => (
                <span
                  key={`${item.id}-pill-${i}`}
                  className={`capability-pill capability-pill-${pill.variant || 'primary'}`}
                  title={pill.title || pill.text}
                >
                  {pill.text}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <Form.Group className="mb-3">
      {label && (
        <div className="d-flex align-items-center justify-content-between mb-2">
          <Form.Label className="fw-semibold mb-0 fs-13 text-dark">
            {label} {required && <span className="text-danger">*</span>}
          </Form.Label>
          <Badge bg="primary-subtle" className="text-primary border border-primary-subtle px-2 py-1 fs-11">
            {labelText || `Selected: ${selectedIds.length}`}
          </Badge>
        </div>
      )}

      {/* Search Input Box */}
      <div className="search-box-wrapper mb-2">
        <IconifyIcon icon="solar:magnifer-broken" className="search-box-icon text-muted" />
        <Form.Control
          className="search-box-input"
          placeholder={placeholder}
          value={search}
          onChange={(e) => {
            const val = e.target.value
            setSearch(val)
            if (onSearchChange) {
              if (searchTimerRef.current) clearTimeout(searchTimerRef.current)
              searchTimerRef.current = setTimeout(() => {
                onSearchChange(val)
              }, 300)
            }
          }}
          disabled={disabled}
        />
        {search && (
          <button
            type="button"
            className="search-box-clear"
            onClick={() => {
              setSearch('')
              if (searchTimerRef.current) clearTimeout(searchTimerRef.current)
              if (onSearchChange) {
                onSearchChange('')
              }
            }}
            disabled={disabled}
          >
            <IconifyIcon icon="solar:close-circle-broken" className="fs-16" />
          </button>
        )}
      </div>

      {/* Control Bar (Select All / Deselect All) */}
      {!disabled && filteredItems.length > 0 && !(allFilteredSelected && noneFilteredSelected) && (
        <div className="control-bar-wrapper d-flex align-items-center justify-content-between mb-2 px-2 py-1 bg-light rounded-2 border">
          <span className="control-bar-count text-muted fs-11 fw-medium">
            {search
              ? `Found ${filteredItems.length} of ${items.length}`
              : `Showing ${filteredItems.length} option${filteredItems.length !== 1 ? 's' : ''}`}
          </span>
          <div className="d-flex align-items-center gap-2">
            {!allFilteredSelected && (
              <button
                type="button"
                className="control-bar-btn select-all text-primary"
                onClick={() => handleBulkSelect(true)}
              >
                Select All
              </button>
            )}
            {!allFilteredSelected && !noneFilteredSelected && (
              <span className="control-bar-separator">|</span>
            )}
            {!noneFilteredSelected && (
              <button
                type="button"
                className="control-bar-btn deselect-all text-danger"
                onClick={() => handleBulkSelect(false)}
              >
                Deselect All
              </button>
            )}
          </div>
        </div>
      )}

      {/* List Container */}
      <div
        className="scrollable-list-container custom-scrollable-container"
        style={{
          maxHeight,
          overflowY: 'auto',
        }}
      >
        {filteredItems.length > 0 ? (
          showGroups ? (
            <>
              <div className="group-header d-flex align-items-center justify-content-between">
                <span className="group-title">
                  <IconifyIcon icon="solar:check-circle-broken" className="text-success fs-14 me-2" />
                  Selected ({selectedIds.length})
                </span>
              </div>
              <div className="checkbox-list-grid mb-3" style={gridStyle}>
                {selectedList.map((item) => renderItem(item, true))}
              </div>

              <div className="group-header d-flex align-items-center justify-content-between">
                <span className="group-title">
                  <IconifyIcon icon="solar:users-group-two-rounded-broken" className="text-primary fs-14 me-2" />
                  Available Options
                </span>
                <span className="badge bg-light text-secondary rounded-pill fs-10 fw-semibold px-2 py-0.5">
                  {unselectedList.length}
                </span>
              </div>
              <div className="checkbox-list-grid" style={gridStyle}>
                {unselectedList.map((item) => renderItem(item, false))}
              </div>
            </>
          ) : (
            <div className="checkbox-list-grid" style={gridStyle}>
              {filteredItems.map((item) => renderItem(item, selectedIds.includes(String(item.id))))}
            </div>
          )
        ) : (
          <div className="text-muted text-center py-5 d-flex flex-column align-items-center justify-content-center">
            <IconifyIcon icon="solar:inbox-line-broken" className="fs-32 mb-2 text-muted-30" />
            <span className="fs-12 fw-medium">{emptyText}</span>
          </div>
        )}

        {hasMore && onLoadMore && (
          <div className="text-center mt-3 pt-2">
            <button
              type="button"
              className="btn btn-sm btn-outline-primary px-3 py-1 fs-12 fw-semibold rounded-pill shadow-sm"
              onClick={onLoadMore}
              disabled={disabled || loadMoreLoading}
            >
              {loadMoreLoading ? (
                <>
                  <Spinner animation="border" size="sm" className="me-1" />
                  Loading more options...
                </>
              ) : (
                <>
                  <IconifyIcon icon="solar:alt-arrow-down-broken" className="me-1 fs-14" />
                  Load More Options
                </>
              )}
            </button>
          </div>
        )}
      </div>

      <style jsx global>{`
        .search-box-wrapper {
          position: relative;
          display: flex;
          align-items: center;
          width: 100%;
        }
        .search-box-icon {
          position: absolute;
          left: 12px;
          top: 50%;
          transform: translateY(-50%);
          font-size: 16px;
          color: #94a3b8 !important;
          pointer-events: none;
          z-index: 5;
        }
        .search-box-input {
          padding-left: 36px !important;
          padding-right: 36px !important;
          height: 38px !important;
          border-radius: 8px !important;
          border: 1px solid #e2e8f0 !important;
          background-color: #f8fafc !important;
          color: #1e293b !important;
          font-size: 13px !important;
          transition: all 0.2s ease-in-out !important;
          box-shadow: none !important;
        }
        .search-box-input:focus {
          background-color: #fff !important;
          border-color: var(--bs-primary) !important;
          box-shadow: 0 0 0 3px rgba(var(--bs-primary-rgb), 0.12) !important;
        }
        .search-box-clear {
          position: absolute;
          right: 10px;
          top: 50%;
          transform: translateY(-50%);
          background: none;
          border: none;
          color: #94a3b8;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 4px;
          border-radius: 50%;
          transition: all 0.15s ease;
          z-index: 5;
        }
        .search-box-clear:hover {
          color: #64748b;
          background-color: #f1f5f9;
        }

        .control-bar-wrapper {
          border: 1px solid #e2e8f0 !important;
          background-color: #f8fafc !important;
        }
        .control-bar-count {
          color: #64748b !important;
        }
        .control-bar-btn {
          background: none;
          border: none;
          padding: 2px 6px;
          font-size: 10.5px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          border-radius: 4px;
          transition: all 0.15s ease;
        }
        .control-bar-btn:hover {
          background-color: rgba(0, 0, 0, 0.04);
        }
        .control-bar-btn.select-all:hover {
          color: var(--bs-primary-hover) !important;
        }
        .control-bar-btn.deselect-all:hover {
          color: #b91c1c !important;
        }
        .control-bar-separator {
          color: #cbd5e1;
          font-size: 11px;
          user-select: none;
        }

        .scrollable-list-container {
          border: 1px solid #e2e8f0 !important;
          border-radius: 8px !important;
          padding: 12px !important;
          background-color: #f8fafc !important;
          box-shadow: inset 0 1px 2px 0 rgba(0, 0, 0, 0.04) !important;
          scrollbar-width: thin;
          scrollbar-color: #cbd5e1 #f8fafc;
        }

        .checkbox-list-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
          gap: 12px;
        }

        .group-header {
          padding: 4px 4px 6px 4px;
          margin-bottom: 6px;
          border-bottom: 1px solid #f1f5f9;
        }
        .group-title {
          font-size: 10.5px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: #64748b;
          display: flex;
          align-items: center;
        }

        .btn-link-action {
          background: none;
          border: none;
          padding: 0;
          font-size: 10px;
          font-weight: 700;
          color: var(--bs-danger);
          text-transform: uppercase;
          letter-spacing: 0.05em;
          transition: color 0.15s ease;
        }
        .btn-link-action:hover {
          color: #b91c1c;
          text-decoration: underline;
        }

        .list-item-interactive {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 10px 14px;
          border-radius: 8px;
          background-color: #ffffff;
          border: 1px solid #e2e8f0;
          border-left: 3px solid transparent;
          transition: all 0.15s ease-in-out;
          box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.04);
        }
        .list-item-interactive:hover {
          background-color: #ffffff;
          border-color: #cbd5e1;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.08), 0 2px 4px -1px rgba(0, 0, 0, 0.04);
          transform: translateY(-1px);
        }
        .list-item-interactive.item-selected {
          background-color: rgba(var(--bs-primary-rgb), 0.03);
          border-color: rgba(var(--bs-primary-rgb), 0.2);
          border-left-color: var(--bs-primary);
          padding-left: 14px;
          box-shadow: 0 2px 4px 0 rgba(var(--bs-primary-rgb), 0.04);
        }
        .list-item-interactive.item-selected:hover {
          background-color: rgba(var(--bs-primary-rgb), 0.05);
          border-color: rgba(var(--bs-primary-rgb), 0.3);
          box-shadow: 0 4px 8px 0 rgba(var(--bs-primary-rgb), 0.08);
          transform: translateY(-1px);
        }

        .checkbox-outline-custom {
          width: 18px;
          height: 18px;
          border: 1.5px solid #cbd5e1;
          border-radius: 4px;
          background-color: #fff;
          transition: all 0.2s ease-in-out;
        }
        .list-item-interactive:hover .checkbox-outline-custom {
          border-color: var(--bs-primary);
          background-color: rgba(var(--bs-primary-rgb), 0.02);
        }

        .item-id-badge {
          font-size: 11px;
          font-weight: 600;
          padding: 3px 8px;
          background-color: #f1f5f9;
          color: #334155;
          border-radius: 4px;
          border: 1px solid #cbd5e1;
          transition: all 0.15s ease;
        }
        .list-item-interactive.item-selected .item-id-badge {
          background-color: rgba(var(--bs-primary-rgb), 0.1);
          color: var(--bs-primary);
          border-color: rgba(var(--bs-primary-rgb), 0.25);
        }

        /* Optional coloured variants for the badge slot (e.g. RFQ coverage:
           "Covers 3/4"). Opt-in via item.badgeVariant — the default badge above
           is unchanged, so the other consumers look identical. */
        .item-id-badge.badge-variant-success {
          background-color: rgba(var(--bs-success-rgb), 0.12);
          color: var(--bs-success);
          border-color: rgba(var(--bs-success-rgb), 0.3);
        }
        .item-id-badge.badge-variant-warning {
          background-color: rgba(var(--bs-warning-rgb), 0.14);
          color: #a1690a;
          border-color: rgba(var(--bs-warning-rgb), 0.35);
        }
        .item-id-badge.badge-variant-muted {
          background-color: #f8fafc;
          color: #94a3b8;
          border-color: #e2e8f0;
        }
        .list-item-interactive.item-selected .item-id-badge.badge-variant-success,
        .list-item-interactive.item-selected .item-id-badge.badge-variant-warning,
        .list-item-interactive.item-selected .item-id-badge.badge-variant-muted {
          /* keep the semantic colour when selected rather than turning primary */
          background-color: inherit;
        }

        /* Capability pills — what a vendor can deliver for this RFQ. */
        .capability-pill {
          font-size: 10.5px;
          font-weight: 600;
          padding: 2px 7px;
          border-radius: 999px;
          border: 1px solid transparent;
          white-space: nowrap;
          max-width: 170px;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .capability-pill-primary {
          background-color: rgba(var(--bs-primary-rgb), 0.1);
          color: var(--bs-primary);
          border-color: rgba(var(--bs-primary-rgb), 0.22);
        }
        .capability-pill-success {
          background-color: rgba(var(--bs-success-rgb), 0.1);
          color: var(--bs-success);
          border-color: rgba(var(--bs-success-rgb), 0.22);
        }
        .capability-pill-info {
          background-color: rgba(var(--bs-info-rgb), 0.1);
          color: var(--bs-info);
          border-color: rgba(var(--bs-info-rgb), 0.22);
        }
        .capability-pill-muted {
          background-color: #f1f5f9;
          color: #94a3b8;
          border-color: #e2e8f0;
        }

        .text-muted-60 {
          color: #64748b !important;
        }
        .text-muted-30 {
          color: #cbd5e1 !important;
        }

        .animate-scale-in {
          animation: scaleIn 0.15s ease-out;
        }
        @keyframes scaleIn {
          from {
            transform: scale(0.85);
            opacity: 0;
          }
          to {
            transform: scale(1);
            opacity: 1;
          }
        }

        .custom-scrollable-container::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollable-container::-webkit-scrollbar-track {
          background: #f8fafc;
          border-radius: 4px;
        }
        .custom-scrollable-container::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 4px;
        }
        .custom-scrollable-container::-webkit-scrollbar-thumb:hover {
          background: #94a3b8;
          border-radius: 4px;
        }

        /* ── Dark Mode Overrides ── */
        html[data-bs-theme='dark'] .scrollable-list-container {
          border: 1px solid var(--bs-border-color) !important;
          background-color: var(--bs-body-bg) !important;
          scrollbar-color: #475569 var(--bs-body-bg);
          box-shadow: inset 0 1px 2px 0 rgba(0, 0, 0, 0.2) !important;
        }
        html[data-bs-theme='dark'] .list-item-interactive {
          background-color: var(--bs-card-bg) !important;
          border-color: var(--bs-border-color) !important;
          color: var(--bs-body-color) !important;
          box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.2);
        }
        html[data-bs-theme='dark'] .list-item-interactive:hover {
          background-color: rgba(255, 255, 255, 0.02) !important;
          border-color: #475569 !important;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.3), 0 2px 4px -1px rgba(0, 0, 0, 0.2);
        }
        html[data-bs-theme='dark'] .checkbox-outline-custom {
          border-color: #475569 !important;
          background-color: var(--bs-body-bg) !important;
        }
        html[data-bs-theme='dark'] .list-item-interactive.item-selected {
          background-color: rgba(var(--bs-primary-rgb), 0.12) !important;
          border-color: rgba(var(--bs-primary-rgb), 0.3) !important;
          box-shadow: 0 2px 4px 0 rgba(var(--bs-primary-rgb), 0.1) !important;
        }
        html[data-bs-theme='dark'] .list-item-interactive.item-selected:hover {
          background-color: rgba(var(--bs-primary-rgb), 0.18) !important;
          border-color: rgba(var(--bs-primary-rgb), 0.4) !important;
        }
        html[data-bs-theme='dark'] .item-id-badge {
          background-color: var(--bs-body-bg) !important;
          color: #94a3b8 !important;
          border-color: var(--bs-border-color) !important;
        }
        html[data-bs-theme='dark'] .list-item-interactive.item-selected .item-id-badge {
          background-color: rgba(var(--bs-primary-rgb), 0.2) !important;
          color: #60a5fa !important;
          border-color: rgba(var(--bs-primary-rgb), 0.3) !important;
        }
        html[data-bs-theme='dark'] .item-id-badge.badge-variant-muted {
          background-color: var(--bs-body-bg) !important;
          color: #64748b !important;
          border-color: var(--bs-border-color) !important;
        }
        html[data-bs-theme='dark'] .capability-pill-muted {
          background-color: var(--bs-body-bg) !important;
          color: #64748b !important;
          border-color: var(--bs-border-color) !important;
        }
        html[data-bs-theme='dark'] .search-box-input {
          background-color: var(--bs-body-bg) !important;
          border-color: var(--bs-border-color) !important;
          color: var(--bs-body-color) !important;
        }
        html[data-bs-theme='dark'] .search-box-input:focus {
          background-color: var(--bs-body-bg) !important;
        }
        html[data-bs-theme='dark'] .search-box-clear:hover {
          background-color: rgba(255, 255, 255, 0.05) !important;
          color: var(--bs-body-color) !important;
        }
        html[data-bs-theme='dark'] .control-bar-wrapper {
          border-color: var(--bs-border-color) !important;
          background-color: var(--bs-body-bg) !important;
        }
        html[data-bs-theme='dark'] .control-bar-btn:hover {
          background-color: rgba(255, 255, 255, 0.05) !important;
        }
        html[data-bs-theme='dark'] .control-bar-separator {
          color: #475569 !important;
        }
        html[data-bs-theme='dark'] .custom-scrollable-container::-webkit-scrollbar-track {
          background: var(--bs-body-bg) !important;
        }
        html[data-bs-theme='dark'] .custom-scrollable-container::-webkit-scrollbar-thumb {
          background: #475569 !important;
        }
        html[data-bs-theme='dark'] .custom-scrollable-container::-webkit-scrollbar-thumb:hover {
          background: #64748b !important;
        }
      `}</style>
    </Form.Group>
  )
}

export default SearchableCheckboxList
