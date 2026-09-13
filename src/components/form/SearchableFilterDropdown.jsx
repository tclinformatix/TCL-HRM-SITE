'use client';

import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { Form, Badge, Spinner, OverlayTrigger, Popover } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

/**
 * SearchableFilterDropdown
 *
 * Dedicated multi-select filter component built specifically for filter bars.
 * - Always maintains a clean 38px single-line trigger (never wraps or breaks row layout).
 * - Displays active summary (e.g., "Active +4") with 1-click clear.
 * - Features a dedicated "Selected Items" tray inside the popup menu for instant review & removal.
 * - Supports both client-side static searching and server-side dynamic fetching.
 * - Emits standard comma-separated string values compatible with standard URL filter hooks.
 */
const SearchableFilterDropdown = ({
  label = '',
  placeholder = '',
  options = [],
  value = '',
  onChange,
  onFilterChange,
  queryParamKey = '',
  disabled = false,
  isStatic = false,
  fetchOptions = null,
  hasMore = false,
  nextUrl = null,
  onLoadMore = null,
  loadMoreLoading = false,
  emptyText = 'No options available',
  className = '',
  required = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef(null);
  const searchTimerRef = useRef(null);

  // Pagination & async loading state
  const [localOptions, setLocalOptions] = useState([]);
  const [localPage, setLocalPage] = useState(1);
  const [localHasMore, setLocalHasMore] = useState(hasMore);
  const [localNextUrl, setLocalNextUrl] = useState(nextUrl);
  const [localLoading, setLocalLoading] = useState(false);
  const [localLoadingMore, setLocalLoadingMore] = useState(false);

  // Sync pagination props when they update
  useEffect(() => {
    setLocalHasMore(hasMore);
  }, [hasMore]);

  useEffect(() => {
    setLocalNextUrl(nextUrl);
  }, [nextUrl]);

  const searchRef = useRef(search);
  useEffect(() => {
    searchRef.current = search;
  }, [search]);

  // Load async data
  const loadData = useCallback(async (searchQuery, pageNum, append = false) => {
    if (!fetchOptions) return;
    if (append) {
      setLocalLoadingMore(true);
    } else {
      setLocalLoading(true);
    }
    try {
      const urlToUse = append ? (localNextUrl || nextUrl) : null;
      const res = await fetchOptions(searchQuery, pageNum, urlToUse);
      const newResults = res?.results || [];
      const hasNext = Boolean(res?.next);

      setLocalOptions((prev) => {
        if (append) {
          const baseList = prev.length > 0 ? prev : (searchQuery.trim() ? [] : (Array.isArray(options) ? options : []));
          const existingIds = new Set(baseList.map((o) => String(o.id ?? o.value)));
          const filteredNew = newResults.filter((o) => !existingIds.has(String(o.id ?? o.value)));
          return [...baseList, ...filteredNew];
        }
        return newResults;
      });
      setLocalPage(pageNum);
      setLocalHasMore(hasNext);
      setLocalNextUrl(res?.next || null);
    } catch (err) {
      console.error('Error fetching filter options:', err);
    } finally {
      setLocalLoading(false);
      setLocalLoadingMore(false);
    }
  }, [fetchOptions, localNextUrl, nextUrl, options]);

  // Clean search input and reset available options when dropdown closes
  useEffect(() => {
    if (!isOpen) {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
      const hadSearch = Boolean(searchRef.current.trim());
      setSearch('');
      setLocalOptions([]);
      setLocalPage(1);
      setLocalHasMore(hasMore);
      setLocalNextUrl(nextUrl);

      if (hadSearch && !isStatic && fetchOptions) {
        loadData('', 1, false);
      }
    }
  }, [isOpen, isStatic, fetchOptions, hasMore, nextUrl, loadData]);

  const effectiveHasMore = Boolean(search.trim() ? localHasMore : (localHasMore || hasMore));

  // Handle Load More click
  const handleLoadMore = useCallback((e) => {
    if (e && e.stopPropagation) e.stopPropagation();
    const canLoad = Boolean(search.trim() ? localHasMore : (localHasMore || hasMore));
    if (fetchOptions && canLoad && !localLoadingMore) {
      loadData(search, localPage + 1, true);
    } else if (typeof onLoadMore === 'function') {
      onLoadMore();
    }
  }, [fetchOptions, localHasMore, hasMore, localLoadingMore, loadData, search, localPage, onLoadMore]);

  const knownOptionsRef = useRef(new Map());

  // Helper to normalize any option item
  const normalizeOption = useCallback((opt) => {
    if (opt === undefined || opt === null || opt === '') return null;
    if (typeof opt === 'string' || typeof opt === 'number') {
      return { id: String(opt), name: String(opt), subtitle: '' };
    }
    const id = opt.value !== undefined ? opt.value : (opt.id !== undefined ? opt.id : opt.name);
    const name = opt.label !== undefined ? opt.label : (opt.name !== undefined ? opt.name : opt.title || String(id));
    return {
      id: String(id),
      name: String(name),
      subtitle: opt.subtitle || opt.code || '',
      ...opt,
    };
  }, []);

  // Normalize selected IDs into an array of strings
  const selectedIds = useMemo(() => {
    if (value === 'all') return [];
    if (Array.isArray(value)) {
      return value.map(String).filter((s) => Boolean(s) && s !== 'all');
    }
    if (typeof value === 'string' && value.trim()) {
      return value.split(',').map((s) => s.trim()).filter((s) => Boolean(s) && s !== 'all');
    }
    if (value !== undefined && value !== null && value !== '' && value !== 'all') {
      return [String(value)];
    }
    return [];
  }, [value]);

  // Keep known options cache updated whenever options prop changes
  useEffect(() => {
    if (Array.isArray(options)) {
      options.forEach((opt) => {
        const item = normalizeOption(opt);
        if (item) {
          knownOptionsRef.current.set(String(item.id).trim(), item);
          if (item.value !== undefined) {
            knownOptionsRef.current.set(String(item.value).trim(), item);
          }
        }
      });
    }
  }, [options, normalizeOption]);

  const sourceOptions = useMemo(() => {
    if (fetchOptions && (search.trim() || localOptions.length > 0)) {
      return localOptions;
    }
    return options;
  }, [fetchOptions, search, localOptions, options]);

  // Normalize options into standard format { id, name, subtitle } and cache them
  const normalizedItems = useMemo(() => {
    if (!Array.isArray(sourceOptions)) return [];
    return sourceOptions.map((opt) => {
      const item = normalizeOption(opt);
      if (item) {
        knownOptionsRef.current.set(String(item.id).trim(), item);
        if (item.value !== undefined) {
          knownOptionsRef.current.set(String(item.value).trim(), item);
        }
      }
      return item;
    }).filter(Boolean);
  }, [sourceOptions, normalizeOption]);

  // Map of selected items for quick access - preserves display names even during filtering
  const selectedItems = useMemo(() => {
    if (selectedIds.length === 0) return [];
    return selectedIds.map((id) => {
      const trimmedId = String(id).trim();
      // 1. Look in current normalized items
      const foundInCurrent = normalizedItems.find(
        (item) => String(item.id).trim() === trimmedId || (item.value !== undefined && String(item.value).trim() === trimmedId)
      );
      if (foundInCurrent) return foundInCurrent;

      // 2. Look in persistent known options cache
      const cached = knownOptionsRef.current.get(trimmedId);
      if (cached) return cached;

      // 3. Fallback only if never seen anywhere
      return { id: trimmedId, name: trimmedId, subtitle: '', isFallback: true };
    });
  }, [selectedIds, normalizedItems]);

  // Filter items in memory for frontend search
  const filteredItems = useMemo(() => {
    if (!search.trim()) return normalizedItems;
    if (fetchOptions) return normalizedItems;
    const q = search.toLowerCase();
    return normalizedItems.filter(
      (item) =>
        String(item.name || '').toLowerCase().includes(q) ||
        String(item.subtitle || '').toLowerCase().includes(q) ||
        String(item.id || '').toLowerCase().includes(q)
    );
  }, [normalizedItems, search, fetchOptions]);

  const scrollListRef = useRef(null);
  const scrollAnchorRef = useRef(null);

  // Sort items so selected ones appear at the top in real-time
  const displayItems = useMemo(() => {
    if (selectedIds.length === 0) return filteredItems;
    const selected = [];
    const unselected = [];
    filteredItems.forEach((item) => {
      if (selectedIds.includes(String(item.id))) {
        selected.push(item);
      } else {
        unselected.push(item);
      }
    });
    return [...selected, ...unselected];
  }, [filteredItems, selectedIds]);

  // Maintain the exact scroll position when an item moves to the top
  useEffect(() => {
    if (scrollAnchorRef.current && scrollListRef.current) {
      const { scrollTop, isSelecting, wasScrolled } = scrollAnchorRef.current;
      const listEl = scrollListRef.current;
      if (wasScrolled) {
        if (isSelecting) {
          listEl.scrollTop = scrollTop + 38;
        } else {
          listEl.scrollTop = Math.max(0, scrollTop - 38);
        }
      }
      scrollAnchorRef.current = null;
    }
  }, [selectedIds]);

  // Click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    };
  }, []);

  // Emit change handler compatible with (val), (key, val), and (event)
  const emitChange = useCallback((nextIds) => {
    const commaString = nextIds.join(',');
    if (onFilterChange && queryParamKey) {
      onFilterChange(queryParamKey, commaString);
    } else if (onChange) {
      onChange({
        target: {
          name: queryParamKey,
          value: commaString,
        },
        value: commaString,
        ids: nextIds,
      });
    }
  }, [onChange, onFilterChange, queryParamKey]);

  // Toggle single item with scroll compensation
  const handleToggle = useCallback((id) => {
    if (disabled) return;
    const idStr = String(id);
    const isSelecting = !selectedIds.includes(idStr);

    if (scrollListRef.current) {
      const listEl = scrollListRef.current;
      scrollAnchorRef.current = {
        scrollTop: listEl.scrollTop,
        wasScrolled: listEl.scrollTop > 5,
        isSelecting,
      };
    }

    const next = isSelecting
      ? [...selectedIds, idStr]
      : selectedIds.filter((item) => item !== idStr);
    emitChange(next);
  }, [disabled, selectedIds, emitChange]);

  // Select all or clear all
  const handleBulkSelect = useCallback((select) => {
    if (disabled) return;
    if (select) {
      const targetIds = filteredItems.map((item) => String(item.id));
      const combined = Array.from(new Set([...selectedIds, ...targetIds]));
      emitChange(combined);
    } else {
      emitChange([]);
    }
  }, [disabled, filteredItems, selectedIds, emitChange]);

  const handleSearchInputChange = (e) => {
    const val = e.target.value;
    setSearch(val);
    if (!isStatic && fetchOptions) {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
      searchTimerRef.current = setTimeout(() => {
        loadData(val, 1, false);
      }, 300);
    }
  };

  const handleClearSearch = () => {
    setSearch('');
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    if (!isStatic && fetchOptions) {
      loadData('', 1, false);
    } else {
      setLocalOptions([]);
      setLocalPage(1);
      setLocalHasMore(hasMore);
      setLocalNextUrl(nextUrl);
    }
  };

  const allFilteredSelected = filteredItems.length > 0 && filteredItems.every((item) => selectedIds.includes(String(item.id)));
  const hasSelections = selectedIds.length > 0;

  return (
    <Form.Group className={`searchable-filter-dropdown-group ${className}`} ref={containerRef} style={{ position: 'relative' }}>
      {/* Field Label Header */}
      {label && (
        <Form.Label className="fw-semibold text-dark fs-13 mb-1.5 text-truncate d-block">
          {label} {required && <span className="text-danger">*</span>}
        </Form.Label>
      )}

      {/* Main Single-Line Trigger Box */}
      <div className="filter-dropdown-trigger-wrapper" style={{ position: 'relative' }}>
        <div
          className={`form-control d-flex align-items-center justify-content-between cursor-pointer ${
            disabled ? 'bg-light text-muted' : ''
          }`}
          onClick={() => !disabled && setIsOpen(!isOpen)}
          style={{
            height: '38px',
            minHeight: '38px',
            paddingLeft: '12px',
            paddingRight: hasSelections ? '56px' : '32px',
            paddingTop: '6px',
            paddingBottom: '6px',
            borderRadius: '8px',
            border: '1px solid var(--bs-border-color)',
            cursor: disabled ? 'not-allowed' : 'pointer',
            boxShadow: isOpen ? '0 0 0 0.15rem rgba(96, 75, 235, 0.15)' : 'none',
            borderColor: isOpen ? 'var(--bs-primary, #604beb)' : 'var(--bs-border-color)',
            transition: 'all 0.2s ease',
            overflow: 'hidden',
            position: 'relative',
          }}
        >
          {/* Summary Text / Badge Display */}
          <div className="d-flex align-items-center flex-grow-1 overflow-hidden" style={{ minWidth: 0 }}>
            {selectedItems.length === 0 ? (
              <span className="fs-13 text-muted text-truncate">
                {placeholder || (label ? `All ${label}` : 'Select options...')}
              </span>
            ) : selectedItems.length === 1 ? (
              <span className="fs-13 fw-semibold text-dark text-truncate">
                {selectedItems[0].name}
              </span>
            ) : (
              <div className="d-flex align-items-center justify-content-between gap-1.5 overflow-hidden flex-grow-1" style={{ minWidth: 0 }}>
                <span className="fs-13 fw-semibold text-dark text-truncate me-1">
                  {selectedItems[0].name}
                </span>
                <OverlayTrigger
                  placement="auto"
                  trigger={['hover', 'focus']}
                  overlay={
                    <Popover
                      id={`popover-${queryParamKey || label || 'filter'}`}
                      className="filter-selected-popover shadow-lg border"
                      style={{
                        maxWidth: '420px',
                        width: 'max-content',
                        borderRadius: '8px',
                        zIndex: 9999,
                      }}
                    >
                      <Popover.Header
                        as="div"
                        className="d-flex align-items-center justify-content-between py-1.5 px-2.5 bg-light border-bottom"
                        style={{ borderTopLeftRadius: '7px', borderTopRightRadius: '7px' }}
                      >
                        <span className="fw-semibold text-secondary text-uppercase fs-11" style={{ letterSpacing: '0.4px' }}>
                          Selected ({selectedItems.length})
                        </span>
                      </Popover.Header>
                      <Popover.Body className="p-2">
                        <div
                          className="d-flex flex-wrap gap-1"
                          style={{
                            maxWidth: '380px',
                            maxHeight: '160px',
                            overflowY: 'auto',
                            scrollbarWidth: 'thin',
                          }}
                        >
                          {selectedItems.map((item) => (
                            <span
                              key={item.id}
                              className="d-inline-flex align-items-center rounded-pill px-2 py-0.5 fs-11 fw-medium"
                              style={{
                                backgroundColor: 'rgba(96, 75, 235, 0.08)',
                                border: '1px solid rgba(96, 75, 235, 0.25)',
                                color: 'var(--bs-primary, #604beb)',
                                maxWidth: '180px',
                              }}
                            >
                              <span className="text-truncate">{item.name}</span>
                            </span>
                          ))}
                        </div>
                      </Popover.Body>
                    </Popover>
                  }
                >
                  <span onClick={(e) => e.stopPropagation()} className="d-inline-flex align-items-center flex-shrink-0 ms-auto">
                    <Badge
                      bg="primary-subtle"
                      className="text-primary border border-primary-subtle px-2 py-0.5 fs-11 rounded-pill flex-shrink-0 fw-semibold cursor-pointer"
                    >
                      +{selectedItems.length - 1}
                    </Badge>
                  </span>
                </OverlayTrigger>
              </div>
            )}
          </div>

          {/* Right Action Icons (Clear + Chevron) */}
          <div
            className="d-flex align-items-center"
            style={{
              position: 'absolute',
              right: '10px',
              top: '50%',
              transform: 'translateY(-50%)',
              gap: '6px',
              zIndex: 5,
            }}
          >
            {hasSelections && (
              <span
                className="text-muted hover-text-danger cursor-pointer d-flex align-items-center justify-content-center p-0.5 rounded-circle"
                title="Clear selection"
                onClick={(e) => {
                  e.stopPropagation();
                  if (!disabled) emitChange([]);
                }}
                style={{
                  width: '18px',
                  height: '18px',
                  transition: 'color 0.15s ease',
                }}
              >
                <IconifyIcon icon="solar:close-circle-broken" className="fs-15" />
              </span>
            )}
            <IconifyIcon
              icon={isOpen ? 'solar:alt-arrow-up-broken' : 'solar:alt-arrow-down-broken'}
              className="text-muted fs-14 flex-shrink-0"
              style={{ pointerEvents: 'none' }}
            />
          </div>
        </div>

        {/* Dropdown Menu Popover */}
        {isOpen && (
          <div
            className="filter-dropdown-menu border rounded-3 p-2.5 shadow-lg animate-fade-in"
            style={{
              position: 'absolute',
              top: '100%',
              left: 0,
              width: '100%',
              minWidth: '250px',
              maxWidth: 'min(360px, 95vw)',
              zIndex: 1050,
              marginTop: '6px',
              backgroundColor: 'var(--bs-body-bg, #ffffff)',
            }}
          >
            {/* 1. Search Box */}
            <div className="search-box-wrapper" style={{ position: 'relative', display: 'flex', alignItems: 'center', marginBottom: '10px' }}>
              <IconifyIcon
                icon="solar:magnifer-broken"
                className="text-muted"
                style={{ position: 'absolute', left: '12px', pointerEvents: 'none', fontSize: '16px' }}
              />
              <Form.Control
                className="fs-12"
                placeholder="Search..."
                value={search}
                onChange={handleSearchInputChange}
                disabled={disabled}
                autoFocus
                style={{
                  paddingLeft: '36px',
                  paddingRight: search ? '32px' : '12px',
                  height: '36px',
                  borderRadius: '7px',
                  fontSize: '12.5px',
                }}
              />
              {search && (
                <button
                  type="button"
                  className="btn btn-link text-muted p-0"
                  style={{
                    position: 'absolute',
                    right: '10px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: 'none',
                    background: 'none',
                  }}
                  onClick={handleClearSearch}
                >
                  <IconifyIcon icon="solar:close-circle-broken" className="fs-16" />
                </button>
              )}
            </div>

            {/* 2. Control Header (Count + Select All / Clear All) */}
            <div
              className="d-flex align-items-center justify-content-between bg-light rounded-2 border"
              style={{ padding: '8px 12px', marginBottom: '10px' }}
            >
              <span className="text-muted fs-11 fw-medium text-truncate">
                {search ? `Found ${filteredItems.length}` : `${normalizedItems.length} option${normalizedItems.length !== 1 ? 's' : ''}`}
              </span>
              <div className="d-flex align-items-center" style={{ gap: '10px' }}>
                {!allFilteredSelected && filteredItems.length > 0 && (
                  <button
                    type="button"
                    className="btn btn-link text-primary p-0 fs-11 fw-semibold text-decoration-none"
                    onClick={() => handleBulkSelect(true)}
                  >
                    Select All
                  </button>
                )}
                {!allFilteredSelected && hasSelections && <span className="text-muted fs-11">•</span>}
                {hasSelections && (
                  <button
                    type="button"
                    className="btn btn-link text-danger p-0 fs-11 fw-semibold text-decoration-none"
                    onClick={() => handleBulkSelect(false)}
                  >
                    Clear All
                  </button>
                )}
              </div>
            </div>

            {/* Options Checklist (Matching UniversalSearchableDropdown Design) */}
            <div
              ref={scrollListRef}
              className="scrollable-options-list"
              style={{
                maxHeight: '260px',
                overflowY: 'auto',
                scrollbarWidth: 'thin',
                display: 'flex',
                flexDirection: 'column',
                padding: '4px',
              }}
            >
              {displayItems.length > 0 ? (
                displayItems.map((item) => {
                  const isSelected = selectedIds.includes(String(item.id));
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleToggle(item.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        width: '100%',
                        padding: '8px 12px',
                        margin: '2px 0',
                        border: 'none',
                        backgroundColor: isSelected
                          ? 'rgba(96, 75, 235, 0.12)'
                          : 'transparent',
                        color: isSelected
                          ? 'var(--bs-primary, #604beb)'
                          : 'inherit',
                        cursor: 'pointer',
                        fontSize: '0.8125rem',
                        borderRadius: '6px',
                        fontWeight: isSelected ? '600' : '500',
                        textAlign: 'left',
                        transition: 'all 0.15s ease-in-out',
                        gap: '12px',
                      }}
                      onMouseEnter={(e) => {
                        if (!isSelected) {
                          e.currentTarget.style.backgroundColor = 'rgba(96, 75, 235, 0.08)';
                          e.currentTarget.style.color = 'var(--bs-primary, #604beb)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!isSelected) {
                          e.currentTarget.style.backgroundColor = 'transparent';
                          e.currentTarget.style.color = 'inherit';
                        }
                      }}
                    >
                      {/* Checkbox Box with Tick */}
                      <div
                        className="flex-shrink-0 d-flex align-items-center justify-content-center"
                        style={{
                          width: '18px',
                          height: '18px',
                          borderRadius: '4px',
                          border: isSelected ? '1.5px solid var(--bs-primary, #604beb)' : '1.5px solid #cbd5e1',
                          backgroundColor: isSelected ? 'var(--bs-primary, #604beb)' : '#ffffff',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        {isSelected && (
                          <svg
                            width="11"
                            height="11"
                            viewBox="0 0 12 12"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                            style={{ display: 'block' }}
                          >
                            <path
                              d="M2.5 6.5L4.8 8.8L9.5 3.5"
                              stroke="#ffffff"
                              strokeWidth="2.2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        )}
                      </div>

                      {/* Label and Subtitle */}
                      <div className="overflow-hidden user-select-none flex-grow-1">
                        <div className="text-truncate" style={{ lineHeight: '1.35' }}>
                          {item.name}
                        </div>
                        {item.subtitle && (
                          <small
                            className="text-muted text-truncate d-block mt-0.5"
                            style={{ fontSize: '0.75rem', opacity: 0.8 }}
                          >
                            {item.subtitle}
                          </small>
                        )}
                      </div>
                    </button>
                  );
                })
              ) : (
                <div className="text-muted text-center py-4 fs-12">
                  <IconifyIcon icon="solar:inbox-line-broken" className="fs-24 mb-1 text-muted d-block mx-auto" />
                  {emptyText}
                </div>
              )}

              {/* Load More Pagination */}
              {Boolean(fetchOptions ? effectiveHasMore : (hasMore || onLoadMore)) && (
                <div className="text-center pt-2 pb-1" style={{ borderTop: '1px solid var(--bs-border-color, #eee)' }}>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-primary w-100 py-1.5 fs-11 fw-semibold rounded-pill d-flex align-items-center justify-content-center"
                    onClick={handleLoadMore}
                    disabled={disabled || (fetchOptions ? localLoadingMore : loadMoreLoading)}
                  >
                    {(fetchOptions ? localLoadingMore : loadMoreLoading) ? (
                      <>
                        <Spinner animation="border" size="sm" className="me-1.5" />
                        Loading more...
                      </>
                    ) : (
                      <>
                        <IconifyIcon icon="solar:alt-arrow-down-broken" className="fs-14 me-1" />
                        Load More Options
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <style jsx global>{`
        .filter-dropdown-menu {
          box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.15), 0 8px 10px -6px rgba(0, 0, 0, 0.1) !important;
        }
        html[data-bs-theme='dark'] .filter-dropdown-menu {
          background-color: var(--bs-card-bg, #1e2227) !important;
          border-color: var(--bs-border-color, #2e343b) !important;
          box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.5) !important;
        }
      `}</style>
    </Form.Group>
  );
};

export default React.memo(SearchableFilterDropdown);
