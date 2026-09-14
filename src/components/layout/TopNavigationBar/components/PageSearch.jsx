'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Modal, Spinner } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { useAppAccess } from '@/context/MenuPermissionContext';
import { usePageTransition } from '@/context/PageTransitionContext';

// Highlight matched search query in text
const HighlightText = ({ text, query }) => {
  if (!query || !text) return <span>{text}</span>;

  const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(${escapedQuery})`, 'gi'));

  return (
    <span>
      {parts.map((part, index) =>
        part.toLowerCase() === query.toLowerCase() ? (
          <mark key={index} className="search-highlight">
            {part}
          </mark>
        ) : (
          part
        )
      )}
    </span>
  );
};

const PageSearch = () => {
  const router = useRouter();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [navigatingItem, setNavigatingItem] = useState(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isMac, setIsMac] = useState(false);
  const [recentSearches, setRecentSearches] = useState([]);
  const inputRef = useRef(null);
  const resultsContainerRef = useRef(null);

  // Retrieve user's accessible searchable items directly from unified provider
  const { searchableItems, loading: accessLoading, canAccess } = useAppAccess();
  const searchablePages = searchableItems || [];

  // Auto-close modal once target page has loaded
  useEffect(() => {
    if (navigatingItem) {
      setIsOpen(false);
      setQuery('');
      setDebouncedQuery('');
      setIsSearching(false);
      setNavigatingItem(null);
    }
  }, [pathname]);

  // Detect OS for shortcut display (Mac: ⌘K, Windows/Linux: Ctrl+K)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setIsMac(/(Mac|iPhone|iPod|iPad)/i.test(navigator.userAgent));

      try {
        const stored = localStorage.getItem('tcl_recent_page_searches');
        if (stored) {
          setRecentSearches(JSON.parse(stored));
        }
      } catch {
        // ignore storage errors
      }
    }
  }, []);

  // Handle live typing
  const handleInputChange = (e) => {
    const val = e.target.value;
    setQuery(val);
    if (val.trim()) {
      setIsSearching(true);
    } else {
      setIsSearching(false);
      setDebouncedQuery('');
    }
  };

  // Debounce search query
  useEffect(() => {
    if (!query.trim()) {
      setDebouncedQuery('');
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
      setIsSearching(false);
    }, 250);

    return () => clearTimeout(timer);
  }, [query]);

  const isSearchActive = isSearching || (query.trim().length > 0 && query.trim() !== debouncedQuery.trim());

  // Global Ctrl+K / Cmd+K keyboard listener
  useEffect(() => {
    const handleGlobalKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  // Compute search results with relevance scoring
  const searchResults = useMemo(() => {
    const cleanQuery = debouncedQuery.trim().toLowerCase();
    if (!cleanQuery) return [];

    const terms = cleanQuery.split(/\s+/).filter(Boolean);

    const scored = searchablePages.map((item) => {
      let score = 0;
      const lowerLabel = (item.label || '').toLowerCase();
      const lowerModule = (item.module || '').toLowerCase();
      const lowerBreadcrumbs = (item.breadcrumbs || []).join(' > ').toLowerCase();
      const searchTerms = (item.searchTerms || '').toLowerCase();

      // Exact label match (highest priority)
      if (lowerLabel === cleanQuery) {
        score += 100;
      } else if (lowerLabel.startsWith(cleanQuery)) {
        score += 60;
      } else if (lowerLabel.includes(cleanQuery)) {
        score += 40;
      }

      // Check terms matching
      let allTermsMatch = true;
      for (const term of terms) {
        if (searchTerms.includes(term)) {
          score += 15;
          if (lowerLabel.includes(term)) score += 10;
          if (lowerBreadcrumbs.includes(term)) score += 5;
        } else {
          allTermsMatch = false;
        }
      }

      if (!allTermsMatch) {
        score = 0;
      }

      return { ...item, score };
    });

    return scored
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 20);
  }, [debouncedQuery, searchablePages]);

  // Group search results by Module for clean section headers
  const groupedResults = useMemo(() => {
    const groups = {};
    searchResults.forEach((item) => {
      const mod = item.module || 'General';
      if (!groups[mod]) {
        groups[mod] = [];
      }
      groups[mod].push(item);
    });
    return groups;
  }, [searchResults]);

  // Suggested popular shortcuts when query is empty
  const suggestedShortcuts = useMemo(() => {
    const popularKeys = [
      'analytics',
      'hr-dashboard',
      'employee-list',
      'record-attendance',
      'attendance-settings',
      'leave-policy',
      'leave-application',
      'salary-setup',
      'settings'
    ];
    return searchablePages
      .filter((p) => popularKeys.some((pk) => p.key === pk || (p.url && p.url.includes(pk))))
      .slice(0, 6);
  }, [searchablePages]);

  // Match any URL or pathname to an indexed page definition
  const resolvePageFromUrl = useCallback((rawUrl) => {
    if (!rawUrl || !searchablePages.length) return null;
    const pathOnly = rawUrl.split('?')[0].replace(/\/$/, '') || '/';

    const exact = searchablePages.find((p) => p.url === rawUrl || p.url === pathOnly || p.url.replace(/\/$/, '') === pathOnly);
    if (exact) return exact;

    const prefixMatches = searchablePages
      .filter((p) => p.url && p.url !== '/' && pathOnly.startsWith(p.url.replace(/\/$/, '')))
      .sort((a, b) => b.url.length - a.url.length);

    return prefixMatches[0] || null;
  }, [searchablePages]);

  // Sync recent pages automatically whenever pathname changes
  useEffect(() => {
    if (!pathname || typeof window === 'undefined' || !searchablePages.length) return;
    const isIgnored = ['/login', '/logout', '/unauthorized', '/not-found', '/error'].some((p) => pathname.includes(p));
    if (isIgnored) return;

    const matchedPage = resolvePageFromUrl(pathname);
    if (!matchedPage) return;

    setRecentSearches((prev) => {
      if (prev.length > 0 && (prev[0].url === matchedPage.url || prev[0].key === matchedPage.key)) {
        return prev;
      }
      const updated = [
        matchedPage,
        ...prev.filter((item) => item.url !== matchedPage.url && item.key !== matchedPage.key)
      ].slice(0, 8);

      try {
        localStorage.setItem('tcl_recent_page_searches', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  }, [pathname, searchablePages, resolvePageFromUrl]);

  // Reset selected index on search change
  useEffect(() => {
    setSelectedIndex(0);
  }, [debouncedQuery, searchResults.length]);

  const { startTransition } = usePageTransition();

  // Handle page navigation
  const handleSelectPage = useCallback((page) => {
    if (!page || !page.url) return;

    setNavigatingItem(page);

    if (typeof startTransition === 'function') {
      startTransition(page.label);
    }

    try {
      const updatedRecent = [
        page,
        ...recentSearches.filter((item) => item.url !== page.url && item.key !== page.key)
      ].slice(0, 8);
      setRecentSearches(updatedRecent);
      localStorage.setItem('tcl_recent_page_searches', JSON.stringify(updatedRecent));
    } catch {}

    setTimeout(() => {
      setIsOpen(false);
      setQuery('');
      setDebouncedQuery('');
      setIsSearching(false);
      setNavigatingItem(null);
      router.push(page.url);
    }, 120);
  }, [recentSearches, router, startTransition]);

  // Clear recent searches
  const handleClearRecent = (e) => {
    e.stopPropagation();
    setRecentSearches([]);
    try {
      localStorage.removeItem('tcl_recent_page_searches');
    } catch {}
  };

  const filteredRecentSearches = useMemo(() => {
    return recentSearches.filter(canAccess);
  }, [recentSearches, canAccess]);

  // Keyboard navigation inside modal input
  const handleKeyDown = (e) => {
    const itemsToNavigate = debouncedQuery.trim()
      ? searchResults
      : (filteredRecentSearches.length > 0 ? filteredRecentSearches : suggestedShortcuts);

    const total = itemsToNavigate.length;
    if (total === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % total);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + total) % total);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (itemsToNavigate[selectedIndex]) {
        handleSelectPage(itemsToNavigate[selectedIndex]);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
    }
  };

  // Scroll active item into view
  useEffect(() => {
    if (resultsContainerRef.current) {
      const activeEl = resultsContainerRef.current.querySelector('.page-search-item.is-selected');
      if (activeEl) {
        activeEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }
  }, [selectedIndex]);

  const currentActiveList = debouncedQuery.trim()
    ? searchResults
    : (filteredRecentSearches.length > 0 ? filteredRecentSearches : suggestedShortcuts);

  return (
    <>
      {/* Topbar Trigger Button (Desktop & Tablet) */}
      <div className="topbar-search-wrapper d-none d-sm-block">
        <button
          type="button"
          className="topbar-search-btn"
          onClick={() => setIsOpen(true)}
          title={`Quick Page Finder (${isMac ? '⌘K' : 'Ctrl+K'})`}
        >
          <span className="search-btn-icon">
            <IconifyIcon icon="ri:search-line" />
          </span>
          <span className="search-btn-text">Search pages, tabs, modules...</span>
          <span className="search-btn-shortcut">
            <kbd>{isMac ? '⌘' : 'Ctrl'}</kbd>
            <kbd>K</kbd>
          </span>
        </button>
      </div>

      {/* Topbar Trigger Icon Button (Mobile) */}
      <div className="topbar-item d-block d-sm-none">
        <button
          type="button"
          className="topbar-button"
          onClick={() => setIsOpen(true)}
          title="Search pages"
        >
          <IconifyIcon icon="ri:search-line" className="fs-22" />
        </button>
      </div>

      {/* Spotlight Command Palette Modal */}
      <Modal
        show={isOpen}
        onHide={() => setIsOpen(false)}
        centered
        dialogClassName="page-search-modal-dialog"
        contentClassName="page-search-modal-content"
        onEntered={() => inputRef.current?.focus()}
      >
        <div className="page-search-header">
          {isSearchActive || Boolean(navigatingItem) || accessLoading ? (
            <Spinner animation="border" size="sm" variant="primary" className="search-input-spinner me-1" />
          ) : (
            <IconifyIcon icon="ri:search-line" className="search-input-icon text-muted fs-20" />
          )}
          <input
            ref={inputRef}
            type="text"
            className="page-search-input"
            placeholder="Type a page, tab, or module name..."
            value={query}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
          />
          {query ? (
            <button
              type="button"
              className="search-clear-btn"
              onClick={() => {
                setQuery('');
                setDebouncedQuery('');
                setIsSearching(false);
                setNavigatingItem(null);
                inputRef.current?.focus();
              }}
              title="Clear search"
            >
              <IconifyIcon icon="ri:close-circle-fill" />
            </button>
          ) : (
            <kbd className="search-modal-esc-hint" onClick={() => setIsOpen(false)}>
              ESC
            </kbd>
          )}
        </div>

        <div className="page-search-body" ref={resultsContainerRef}>
          {isSearchActive ? (
            <div className="page-search-loading text-center py-5">
              <div className="search-spinner-wrap mb-3">
                <Spinner animation="border" variant="primary" style={{ width: '2.2rem', height: '2.2rem' }} />
              </div>
              <h6 className="fw-semibold mb-1">Searching pages...</h6>
              <p className="text-muted fs-13 mb-0">
                Finding matching pages, tabs, and modules for &ldquo;<strong>{query}</strong>&rdquo;
              </p>
            </div>
          ) : accessLoading ? (
            <div className="page-search-loading text-center py-5">
              <div className="search-spinner-wrap mb-3">
                <Spinner animation="border" variant="primary" style={{ width: '2.2rem', height: '2.2rem' }} />
              </div>
              <h6 className="fw-semibold mb-1">Loading system pages...</h6>
              <p className="text-muted fs-13 mb-0">Synchronizing accessible modules and permissions...</p>
            </div>
          ) : debouncedQuery.trim() ? (
            searchResults.length > 0 ? (
              <div className="page-search-results">
                {Object.entries(groupedResults).map(([moduleName, items]) => (
                  <div key={moduleName} className="page-search-group">
                    <div className="page-search-group-title">
                      <span>{moduleName}</span>
                      <span className="badge bg-light text-secondary rounded-pill fs-11">
                        {items.length}
                      </span>
                    </div>
                    {items.map((item) => {
                      const itemIndex = currentActiveList.findIndex((it) => it.url === item.url && it.label === item.label);
                      const isSelected = itemIndex === selectedIndex;
                      const isItemNavigating = navigatingItem?.url === item.url;

                      return (
                        <div
                          key={item.key + item.url}
                          className={`page-search-item ${isSelected ? 'is-selected' : ''} ${isItemNavigating ? 'is-navigating' : ''}`}
                          onClick={() => handleSelectPage(item)}
                          onMouseEnter={() => setSelectedIndex(itemIndex)}
                          role="button"
                          tabIndex={0}
                        >
                          <div className="page-search-item-icon">
                            {isItemNavigating ? (
                              <Spinner animation="border" size="sm" variant="primary" />
                            ) : (
                              <IconifyIcon icon={item.icon || 'ri:file-list-line'} />
                            )}
                          </div>
                          <div className="page-search-item-content">
                            <div className="page-search-item-title">
                              <HighlightText text={item.label} query={debouncedQuery} />
                            </div>
                            <div className="page-search-item-breadcrumb">
                              {(item.breadcrumbs || []).map((crumb, cIdx) => (
                                <span key={cIdx}>
                                  {cIdx > 0 && <span className="breadcrumb-separator">›</span>}
                                  <span>{crumb}</span>
                                </span>
                              ))}
                            </div>
                          </div>
                          <div className="page-search-item-action">
                            {isItemNavigating ? (
                              <span className="enter-badge d-inline-flex align-items-center gap-1">
                                <Spinner animation="border" size="sm" style={{ width: '0.8rem', height: '0.8rem', borderWidth: '1.5px' }} />
                                <span>Opening...</span>
                              </span>
                            ) : isSelected ? (
                              <span className="enter-badge">
                                <span>Go to page</span>
                                <IconifyIcon icon="ri:corner-down-left-line" className="ms-1" />
                              </span>
                            ) : (
                              <IconifyIcon icon="ri:arrow-right-s-line" className="arrow-hint" />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            ) : (
              <div className="page-search-empty text-center py-5">
                <div className="empty-icon-wrap mb-3">
                  <IconifyIcon icon="ri:file-search-line" className="fs-48 text-muted" />
                </div>
                <h6 className="fw-semibold mb-1">No pages found</h6>
                <p className="text-muted fs-13 mb-0">
                  No matching page or tab found for &ldquo;<strong>{debouncedQuery}</strong>&rdquo;. Try searching for &ldquo;Employee&rdquo;, &ldquo;Attendance&rdquo;, &ldquo;GL Wiring&rdquo;, or &ldquo;Payroll&rdquo;.
                </p>
              </div>
            )
          ) : (
            <div className="page-search-idle">
              {filteredRecentSearches.length > 0 && (
                <div className="page-search-group">
                  <div className="page-search-group-title d-flex justify-content-between align-items-center">
                    <span className="d-flex align-items-center gap-1">
                      <IconifyIcon icon="ri:history-line" className="text-primary" />
                      <span>Recent Pages</span>
                    </span>
                    <button
                      type="button"
                      className="btn btn-link btn-sm p-0 text-decoration-none text-muted fs-12 clear-recent-link"
                      onClick={handleClearRecent}
                    >
                      Clear history
                    </button>
                  </div>
                  {filteredRecentSearches.map((item, idx) => {
                    const isSelected = idx === selectedIndex;
                    const isItemNavigating = navigatingItem?.url === item.url;
                    return (
                      <div
                        key={'recent-' + item.url + idx}
                        className={`page-search-item ${isSelected ? 'is-selected' : ''} ${isItemNavigating ? 'is-navigating' : ''}`}
                        onClick={() => handleSelectPage(item)}
                        onMouseEnter={() => setSelectedIndex(idx)}
                        role="button"
                        tabIndex={0}
                      >
                        <div className="page-search-item-icon recent-icon">
                          {isItemNavigating ? (
                            <Spinner animation="border" size="sm" variant="primary" />
                          ) : (
                            <IconifyIcon icon={item.icon || 'ri:time-line'} />
                          )}
                        </div>
                        <div className="page-search-item-content">
                          <div className="page-search-item-title">{item.label}</div>
                          <div className="page-search-item-breadcrumb text-muted">
                            {item.breadcrumbs?.join(' › ') || item.module}
                          </div>
                        </div>
                        <div className="page-search-item-action">
                          {isItemNavigating ? (
                            <span className="enter-badge d-inline-flex align-items-center gap-1">
                              <Spinner animation="border" size="sm" style={{ width: '0.8rem', height: '0.8rem', borderWidth: '1.5px' }} />
                              <span>Opening...</span>
                            </span>
                          ) : isSelected ? (
                            <span className="enter-badge">
                              <IconifyIcon icon="ri:corner-down-left-line" />
                            </span>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Quick Jump Suggestions */}
              <div className="page-search-group mt-2">
                <div className="page-search-group-title">
                  <span className="d-flex align-items-center gap-1">
                    <IconifyIcon icon="ri:flashlight-line" className="text-warning" />
                    <span>Quick Jump</span>
                  </span>
                </div>
                <div className="quick-jump-grid">
                  {suggestedShortcuts.map((item, idx) => {
                    const actualIdx = filteredRecentSearches.length + idx;
                    const isSelected = actualIdx === selectedIndex;
                    const isItemNavigating = navigatingItem?.url === item.url;

                    return (
                      <div
                        key={'suggested-' + item.url + idx}
                        className={`quick-jump-card ${isSelected ? 'is-selected' : ''} ${isItemNavigating ? 'is-navigating' : ''}`}
                        onClick={() => handleSelectPage(item)}
                        onMouseEnter={() => setSelectedIndex(actualIdx)}
                        role="button"
                        tabIndex={0}
                      >
                        <div className="quick-jump-icon">
                          {isItemNavigating ? (
                            <Spinner animation="border" size="sm" variant="primary" />
                          ) : (
                            <IconifyIcon icon={item.icon} />
                          )}
                        </div>
                        <div className="quick-jump-details">
                          <div className="quick-jump-title">{item.label}</div>
                          <div className="quick-jump-module">{item.module}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Shortcut Navigation Bar */}
        <div className="page-search-footer">
          <div className="shortcut-hints">
            <span className="hint-item">
              <kbd>↑</kbd> <kbd>↓</kbd> <span className="text-muted">to navigate</span>
            </span>
            <span className="hint-item">
              <kbd>↵</kbd> <span className="text-muted">to select</span>
            </span>
            <span className="hint-item">
              <kbd>esc</kbd> <span className="text-muted">to close</span>
            </span>
          </div>
          <div className="search-count text-muted fs-12">
            {query.trim() ? `${searchResults.length} page${searchResults.length === 1 ? '' : 's'}` : `${searchablePages.length} pages indexed`}
          </div>
        </div>
      </Modal>
    </>
  );
};

export default PageSearch;
