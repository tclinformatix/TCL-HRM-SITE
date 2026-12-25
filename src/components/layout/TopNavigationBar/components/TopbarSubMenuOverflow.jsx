'use client';

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import ReactDOM from 'react-dom';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import clsx from 'clsx';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const QUICK_FILTER_THRESHOLD = 7;
const POPOVER_MARGIN = 12;

/**
 * TopbarSubMenuOverflow
 *
 * Dual-mode popover menu used for:
 *  - `variant="more"` (Desktop): the trailing `••• +N` overflow pill inside the topbar rail.
 *  - `variant="mobile"` (< 768px): the compact single-pill dropdown switcher showing all
 *    permitted sibling sub-menus for the active module.
 *
 * Renders into `document.body` via a portal so it is never clipped by topbar overflow
 * rules, clamps cleanly inside the viewport, and supports full keyboard navigation.
 */
export default function TopbarSubMenuOverflow({
  items = [],
  activeKey = null,
  moduleLabel = '',
  activeLabel = '',
  variant = 'more',
}) {
  const router = useRouter();
  const pathname = usePathname();
  const popoverId = useId();

  const [isOpen, setIsOpen] = useState(false);
  const [filterText, setFilterText] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [popoverStyle, setPopoverStyle] = useState(null);

  const triggerRef = useRef(null);
  const popoverRef = useRef(null);
  const filterInputRef = useRef(null);
  const listRef = useRef(null);

  const isMobileVariant = variant === 'mobile';
  const showQuickFilter = items.length > QUICK_FILTER_THRESHOLD;

  const filteredItems = useMemo(() => {
    const query = filterText.trim().toLowerCase();
    if (!query) return items;
    return items.filter((item) => (item.label || '').toLowerCase().includes(query));
  }, [items, filterText]);

  const computePopoverPosition = useCallback(() => {
    if (typeof window === 'undefined' || !triggerRef.current) return;

    const rect = triggerRef.current.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const targetWidth = isMobileVariant
      ? Math.min(280, viewportWidth - POPOVER_MARGIN * 2)
      : Math.min(276, viewportWidth - POPOVER_MARGIN * 2);

    // Align right edge to trigger on desktop, left edge on mobile, clamped to viewport
    let left = isMobileVariant ? rect.left : rect.right - targetWidth;
    if (left + targetWidth > viewportWidth - POPOVER_MARGIN) {
      left = viewportWidth - targetWidth - POPOVER_MARGIN;
    }
    if (left < POPOVER_MARGIN) {
      left = POPOVER_MARGIN;
    }

    const top = rect.bottom + 8;
    const maxHeight = Math.max(180, Math.min(420, viewportHeight - top - POPOVER_MARGIN));

    setPopoverStyle({
      position: 'fixed',
      top: `${top}px`,
      left: `${left}px`,
      width: `${targetWidth}px`,
      maxHeight: `${maxHeight}px`,
      zIndex: 1055,
    });
  }, [isMobileVariant]);

  // Close popover whenever route changes
  useEffect(() => {
    setIsOpen(false);
    setFilterText('');
  }, [pathname]);

  // Reposition on open, resize, and scroll
  useEffect(() => {
    if (!isOpen) return undefined;

    computePopoverPosition();

    const handleReposition = () => computePopoverPosition();
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);

    return () => {
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [isOpen, computePopoverPosition]);

  // Reset highlight index when popover opens or filter changes
  useEffect(() => {
    if (!isOpen) return;
    const activeIdx = filteredItems.findIndex((item) => item.key === activeKey);
    setHighlightedIndex(activeIdx >= 0 ? activeIdx : 0);
  }, [isOpen, filteredItems, activeKey]);

  // Focus filter input (if shown) or popover container on open
  useEffect(() => {
    if (!isOpen) return undefined;
    const frame = requestAnimationFrame(() => {
      if (showQuickFilter && filterInputRef.current) {
        filterInputRef.current.focus();
      } else if (popoverRef.current) {
        popoverRef.current.focus();
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [isOpen, showQuickFilter]);

  // Close on outside click
  useEffect(() => {
    if (!isOpen) return undefined;

    const handleMouseDown = (event) => {
      if (
        triggerRef.current &&
        !triggerRef.current.contains(event.target) &&
        popoverRef.current &&
        !popoverRef.current.contains(event.target)
      ) {
        setIsOpen(false);
        setFilterText('');
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    return () => document.removeEventListener('mousedown', handleMouseDown);
  }, [isOpen]);

  // Keep highlighted row scrolled into view
  useEffect(() => {
    if (!isOpen || !listRef.current) return;
    const activeRow = listRef.current.querySelector(`[data-overflow-index="${highlightedIndex}"]`);
    if (activeRow && typeof activeRow.scrollIntoView === 'function') {
      activeRow.scrollIntoView({ block: 'nearest' });
    }
  }, [isOpen, highlightedIndex]);

  const closeAndReturnFocus = useCallback(() => {
    setIsOpen(false);
    setFilterText('');
    triggerRef.current?.focus();
  }, []);

  const navigateToItem = useCallback(
    (item) => {
      if (!item || item.isDisabled) return;
      setIsOpen(false);
      setFilterText('');

      if (!item.url) return;
      if (item.target === '_blank' || item.url.startsWith('http')) {
        window.open(item.url, item.target || '_blank', 'noopener,noreferrer');
      } else {
        router.push(item.url);
      }
    },
    [router]
  );

  const handlePopoverKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeAndReturnFocus();
      return;
    }

    if (filteredItems.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setHighlightedIndex((prev) => (prev + 1) % filteredItems.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setHighlightedIndex((prev) => (prev - 1 + filteredItems.length) % filteredItems.length);
    } else if (event.key === 'Home') {
      event.preventDefault();
      setHighlightedIndex(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      setHighlightedIndex(filteredItems.length - 1);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const target = filteredItems[highlightedIndex];
      if (target) {
        navigateToItem(target);
      }
    }
  };

  if (!items || items.length === 0) return null;

  const toggleOpen = () => {
    if (!isOpen) {
      computePopoverPosition();
      setIsOpen(true);
    } else {
      setIsOpen(false);
      setFilterText('');
    }
  };

  const triggerLabel = isMobileVariant
    ? `Switch ${moduleLabel || 'page'}: ${activeLabel}`
    : `More ${moduleLabel ? `${moduleLabel} ` : ''}sub-menus (${items.length} more)`;

  return (
    <>
      {isMobileVariant ? (
        <button
          ref={triggerRef}
          type="button"
          className={clsx('topbar-submenu-mobile-trigger', { 'is-open': isOpen })}
          onClick={toggleOpen}
          aria-haspopup="menu"
          aria-expanded={isOpen}
          aria-controls={isOpen ? popoverId : undefined}
          aria-label={triggerLabel}
          title={activeLabel || moduleLabel}
        >
          <span className="topbar-submenu-mobile-label">{activeLabel || moduleLabel}</span>
          {items.length > 1 && (
            <IconifyIcon
              icon="ri:arrow-down-s-line"
              className="topbar-submenu-mobile-chevron"
            />
          )}
        </button>
      ) : (
        <button
          ref={triggerRef}
          type="button"
          className={clsx('topbar-submenu-more-btn', { 'is-open': isOpen })}
          onClick={toggleOpen}
          aria-haspopup="menu"
          aria-expanded={isOpen}
          aria-controls={isOpen ? popoverId : undefined}
          aria-label={triggerLabel}
          title={`${items.length} more in ${moduleLabel || 'this module'}`}
        >
          <IconifyIcon icon="ri:more-fill" className="topbar-submenu-more-icon" />
          <span className="topbar-submenu-more-count">+{items.length}</span>
        </button>
      )}

      {isOpen &&
        popoverStyle &&
        typeof document !== 'undefined' &&
        ReactDOM.createPortal(
          <div
            ref={popoverRef}
            id={popoverId}
            role="menu"
            tabIndex={-1}
            aria-label={`${moduleLabel || 'Module'} sub-menus`}
            style={popoverStyle}
            className="topbar-submenu-popover"
            onKeyDown={handlePopoverKeyDown}
          >
            {moduleLabel && (
              <div className="topbar-submenu-popover-header">
                <span className="topbar-submenu-popover-title">{moduleLabel}</span>
                <span className="topbar-submenu-popover-badge">{items.length}</span>
              </div>
            )}

            {showQuickFilter && (
              <div className="topbar-submenu-popover-filter">
                <IconifyIcon icon="ri:filter-3-line" className="topbar-submenu-filter-icon" />
                <input
                  ref={filterInputRef}
                  type="text"
                  className="topbar-submenu-filter-input"
                  placeholder="Filter menus..."
                  value={filterText}
                  onChange={(e) => setFilterText(e.target.value)}
                  aria-label="Filter sub-menus"
                />
                {filterText && (
                  <button
                    type="button"
                    className="topbar-submenu-filter-clear"
                    onClick={() => {
                      setFilterText('');
                      filterInputRef.current?.focus();
                    }}
                    aria-label="Clear filter"
                  >
                    <IconifyIcon icon="ri:close-line" />
                  </button>
                )}
              </div>
            )}

            <div ref={listRef} className="topbar-submenu-popover-list">
              {filteredItems.length === 0 ? (
                <div className="topbar-submenu-popover-empty">No matching menus</div>
              ) : (
                filteredItems.map((item, idx) => {
                  const isActive = item.key === activeKey;
                  const isHighlighted = idx === highlightedIndex;
                  const isExternal = item.target === '_blank' || item.url?.startsWith('http');

                  const itemClasses = clsx('topbar-submenu-popover-item', {
                    'is-active': isActive,
                    'is-highlighted': isHighlighted,
                    disabled: item.isDisabled,
                  });

                  const content = (
                    <>
                      <span className="topbar-submenu-popover-item-dot" aria-hidden="true" />
                      <span className="topbar-submenu-popover-item-label">{item.label}</span>
                      {item.badge && (
                        <span className={`badge badge-pill bg-${item.badge.variant} ms-auto`}>
                          {item.badge.text}
                        </span>
                      )}
                      {isActive && (
                        <IconifyIcon
                          icon="ri:check-line"
                          className="topbar-submenu-popover-item-check"
                        />
                      )}
                    </>
                  );

                  if (isExternal) {
                    return (
                      <a
                        key={item.key}
                        href={item.url ?? '#'}
                        target={item.target || '_blank'}
                        rel="noopener noreferrer"
                        role="menuitem"
                        data-overflow-index={idx}
                        className={itemClasses}
                        aria-current={isActive ? 'page' : undefined}
                        onMouseEnter={() => setHighlightedIndex(idx)}
                        onClick={() => {
                          setIsOpen(false);
                          setFilterText('');
                        }}
                      >
                        {content}
                      </a>
                    );
                  }

                  return (
                    <Link
                      key={item.key}
                      href={item.url ?? '#'}
                      prefetch={false}
                      role="menuitem"
                      data-overflow-index={idx}
                      className={itemClasses}
                      aria-current={isActive ? 'page' : undefined}
                      onMouseEnter={() => setHighlightedIndex(idx)}
                      onClick={() => {
                        setIsOpen(false);
                        setFilterText('');
                      }}
                    >
                      {content}
                    </Link>
                  );
                })
              )}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
