'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Spinner } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { http } from '@/utils/httpClient';
import { useMenuPermissionContext } from '@/context/MenuPermissionContext';
import { usePageTransition } from '@/context/PageTransitionContext';
import { MENU_ITEMS } from '@/assets/data/menu-items';
import { authManager } from '@/utils/secureTokenManager';
import { registerCacheClearer } from '@/utils/sessionCache';

let cachedSearchIndexMod = null;
let searchIndexLoadPromise = null;
const loadSearchIndexModule = () => {
  if (cachedSearchIndexMod) return Promise.resolve(cachedSearchIndexMod);
  if (!searchIndexLoadPromise) {
    searchIndexLoadPromise = import('@/assets/data/searchIndex').then((mod) => {
      cachedSearchIndexMod = mod;
      return mod;
    });
  }
  return searchIndexLoadPromise;
};

let cachedViewPermissions = null;
let viewPermissionsPromise = null;
registerCacheClearer(() => {
  cachedViewPermissions = null;
  viewPermissionsPromise = null;
});

const fetchCachedViewPermissions = () => {
  if (cachedViewPermissions) return Promise.resolve(cachedViewPermissions);
  if (!viewPermissionsPromise) {
    viewPermissionsPromise = http
      .get('/api/system_manager/common-properties/view-permissions/')
      .then((data) => {
        if (data && typeof data === 'object') {
          cachedViewPermissions = data;
          return data;
        }
        return null;
      })
      .catch(() => null)
      .finally(() => {
        viewPermissionsPromise = null;
      });
  }
  return viewPermissionsPromise;
};

const DEFAULT_POPULAR_KEYS = [
  'analytics',
  'hr-analytics',
  'salary-structures',
  'payroll-analytics',
  'project-analytics',
  'employee',
  'record-attendance',
  'attendance-settings',
  'leave-policy',
  'my-leave-requests',
  'settings',
];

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
  const [pageVisitCounts, setPageVisitCounts] = useState({});
  const [searchIndexMod, setSearchIndexMod] = useState(() => cachedSearchIndexMod);
  const [protectedPermissionsMap, setProtectedPermissionsMap] = useState(
    () => cachedSearchIndexMod?.DEFAULT_PROTECTED_PERMISSIONS || {}
  );
  const wrapperRef = useRef(null);
  const inputRef = useRef(null);
  const mobileInputRef = useRef(null);
  const desktopResultsRef = useRef(null);
  const mobileResultsRef = useRef(null);

  // Retrieve user's accessible menu items & permissions
  const menuContext = useMenuPermissionContext();
  const menuSource = (menuContext?.filteredMenuItems && menuContext.filteredMenuItems.length > 0)
    ? menuContext.filteredMenuItems
    : MENU_ITEMS;
  const menuPermissions = menuContext?.menuPermissions || {};

  // Defer searchIndex loading + view-permissions fetch until Search opens or the browser is idle
  useEffect(() => {
    let active = true;

    const hydrateSearch = () => {
      loadSearchIndexModule()
        .then((mod) => {
          if (!active) return;
          setSearchIndexMod(mod);
          if (mod?.DEFAULT_PROTECTED_PERMISSIONS) {
            setProtectedPermissionsMap((prev) => ({
              ...mod.DEFAULT_PROTECTED_PERMISSIONS,
              ...prev,
            }));
          }
        })
        .catch(() => {});

      fetchCachedViewPermissions().then((data) => {
        if (active && data && typeof data === 'object') {
          setProtectedPermissionsMap((prev) => ({ ...prev, ...data }));
        }
      });
    };

    if (isOpen) {
      hydrateSearch();
      return () => {
        active = false;
      };
    }

    if (cachedSearchIndexMod) {
      return () => {
        active = false;
      };
    }

    if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
      const idleId = window.requestIdleCallback(hydrateSearch, { timeout: 2000 });
      return () => {
        active = false;
        window.cancelIdleCallback(idleId);
      };
    }

    const timerId = setTimeout(hydrateSearch, 1500);
    return () => {
      active = false;
      clearTimeout(timerId);
    };
  }, [isOpen]);

  // Auto-close dropdown once target page has loaded (pathname changed)
  useEffect(() => {
    if (navigatingItem) {
      setIsOpen(false);
      setQuery('');
      setDebouncedQuery('');
      setIsSearching(false);
      setNavigatingItem(null);
      inputRef.current?.blur();
      mobileInputRef.current?.blur();
    }
  }, [pathname, navigatingItem]);

  // Detect OS for shortcut display (Mac: ⌘K, Windows/Linux: Ctrl+K) & load persisted history
  useEffect(() => {
    if (typeof window === 'undefined') return;
    setIsMac(/(Mac|iPhone|iPod|iPad)/i.test(navigator.userAgent));

    try {
      const stored = localStorage.getItem('tcl_recent_page_searches');
      if (stored) {
        setRecentSearches(JSON.parse(stored));
      }
    } catch {
      // ignore storage errors
    }

    try {
      const storedCounts = localStorage.getItem('tcl_page_visit_counts');
      if (storedCounts) {
        setPageVisitCounts(JSON.parse(storedCounts));
      } else {
        const storedRecent = localStorage.getItem('tcl_recent_page_searches');
        if (storedRecent) {
          const parsedRecent = JSON.parse(storedRecent);
          if (Array.isArray(parsedRecent) && parsedRecent.length > 0) {
            const seedCounts = {};
            parsedRecent.forEach((item, idx) => {
              if (item?.url) {
                const canonical = item.url.split('?')[0].replace(/\/$/, '') || '/';
                seedCounts[canonical] = {
                  count: Math.max(1, parsedRecent.length - idx),
                  lastVisited: Date.now() - idx * 120000,
                };
              }
            });
            localStorage.setItem('tcl_page_visit_counts', JSON.stringify(seedCounts));
            setPageVisitCounts(seedCounts);
          }
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Handle live typing with debounced loading state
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

  // Debounce search calculation and turn off spinner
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
    }, 280);

    return () => clearTimeout(timer);
  }, [query]);

  // Synchronous check to guarantee spinner appears on the exact first frame of user input
  const isSearchActive = isSearching || (query.trim().length > 0 && query.trim() !== debouncedQuery.trim());

  // Global Ctrl+K / Cmd+K keyboard listener
  useEffect(() => {
    const handleGlobalKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const isDesktopVisible = inputRef.current && inputRef.current.offsetParent !== null;

        setIsOpen((prev) => {
          const next = !prev;
          if (next) {
            requestAnimationFrame(() => {
              const targetInput = isDesktopVisible ? inputRef.current : mobileInputRef.current;
              targetInput?.focus();
              targetInput?.select?.();
            });
          } else {
            inputRef.current?.blur();
            mobileInputRef.current?.blur();
          }
          return next;
        });
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  // Close anchored dropdown when clicking outside the search wrapper
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  // Focus mobile dropdown input when opened on < xl viewports
  useEffect(() => {
    if (!isOpen) return;
    const isDesktopVisible = inputRef.current && inputRef.current.offsetParent !== null;
    if (!isDesktopVisible) {
      requestAnimationFrame(() => {
        mobileInputRef.current?.focus();
      });
    }
  }, [isOpen]);

  // Permission check for any searchable item
  const canViewItem = useCallback((item) => {
    if (!searchIndexMod?.canViewSearchItem) return false;
    const isSuperUser = typeof authManager?.isSuperUser === 'function' && authManager.isSuperUser();
    return searchIndexMod.canViewSearchItem(item, { isSuperUser, menuPermissions, protectedPermissionsMap });
  }, [searchIndexMod, menuPermissions, protectedPermissionsMap]);

  // Index all accessible pages, hidden sub-tabs, and deep-link tabs enriched with FEATURES_REGISTRY.keywords
  const searchablePages = useMemo(() => {
    if (!searchIndexMod?.buildSearchablePages) return [];
    return searchIndexMod.buildSearchablePages({ menuSource, canView: canViewItem });
  }, [searchIndexMod, menuSource, canViewItem]);

  // Compute search results with relevance scoring
  const searchResults = useMemo(() => {
    if (!searchIndexMod?.scoreSearchResults || !searchablePages.length) return [];
    return searchIndexMod.scoreSearchResults(searchablePages, debouncedQuery, 20);
  }, [searchIndexMod, searchablePages, debouncedQuery]);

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

  // Match any URL or pathname to an indexed page definition
  const resolvePageFromUrl = useCallback((rawUrl) => {
    if (!rawUrl || !searchablePages.length) return null;
    const pathOnly = rawUrl.split('?')[0].replace(/\/$/, '') || '/';

    const exact = searchablePages.find(
      (p) => p.url === rawUrl || p.url === pathOnly || p.url.replace(/\/$/, '') === pathOnly
    );
    if (exact) return exact;

    const prefixMatches = searchablePages
      .filter((p) => p.url && p.url !== '/' && pathOnly.startsWith(p.url.replace(/\/$/, '')))
      .sort((a, b) => b.url.length - a.url.length);

    return prefixMatches[0] || null;
  }, [searchablePages]);

  // Record page visit frequency & update timestamp for frecency calculation
  const recordPageVisit = useCallback((page) => {
    if (!page || !page.url || typeof window === 'undefined') return;
    try {
      const stored = localStorage.getItem('tcl_page_visit_counts');
      const countsMap = stored ? JSON.parse(stored) : {};
      const canonicalUrl = page.url.split('?')[0].replace(/\/$/, '') || '/';
      const prev = countsMap[canonicalUrl] || { count: 0, lastVisited: 0 };

      const updated = {
        ...countsMap,
        [canonicalUrl]: {
          count: (prev.count || 0) + 1,
          lastVisited: Date.now(),
        },
      };

      const entries = Object.entries(updated);
      if (entries.length > 100) {
        entries.sort((a, b) => (b[1].lastVisited || 0) - (a[1].lastVisited || 0));
        const trimmed = Object.fromEntries(entries.slice(0, 100));
        localStorage.setItem('tcl_page_visit_counts', JSON.stringify(trimmed));
        setPageVisitCounts(trimmed);
      } else {
        localStorage.setItem('tcl_page_visit_counts', JSON.stringify(updated));
        setPageVisitCounts(updated);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Frequently used pages ranked by frecency score (visit count weighted by recency)
  const frequentPages = useMemo(() => {
    if (!searchablePages.length) return [];

    const now = Date.now();
    const scoredList = [];
    const seenUrls = new Set();

    Object.entries(pageVisitCounts || {}).forEach(([rawUrl, data]) => {
      if (!data || !data.count) return;
      const matched = resolvePageFromUrl(rawUrl);
      if (!matched || !canViewItem(matched)) return;

      const canonicalUrl = matched.url.split('?')[0].replace(/\/$/, '') || '/';
      if (seenUrls.has(canonicalUrl)) return;

      const ageInHours = (now - (data.lastVisited || now)) / (1000 * 60 * 60);
      let recencyMultiplier = 1;
      if (ageInHours <= 24) {
        recencyMultiplier = 3.0;
      } else if (ageInHours <= 72) {
        recencyMultiplier = 2.0;
      } else if (ageInHours <= 168) {
        recencyMultiplier = 1.5;
      } else if (ageInHours > 720) {
        recencyMultiplier = 0.5;
      }

      const score = (data.count || 1) * recencyMultiplier;
      seenUrls.add(canonicalUrl);
      scoredList.push({
        ...matched,
        _frecencyScore: score,
        _visitCount: data.count,
      });
    });

    scoredList.sort((a, b) => b._frecencyScore - a._frecencyScore);

    const fallbackList = [];
    for (const key of DEFAULT_POPULAR_KEYS) {
      const fallbackItem = searchablePages.find(
        (p) => (p.key === key || p.url.includes(key)) && canViewItem(p)
      );
      if (fallbackItem) {
        const canonical = fallbackItem.url.split('?')[0].replace(/\/$/, '') || '/';
        if (!seenUrls.has(canonical)) {
          seenUrls.add(canonical);
          fallbackList.push(fallbackItem);
        }
      }
    }

    return [...scoredList, ...fallbackList].slice(0, 4);
  }, [searchablePages, pageVisitCounts, resolvePageFromUrl, canViewItem]);

  // Sync recent pages and frequency counter whenever pathname changes
  useEffect(() => {
    if (!pathname || typeof window === 'undefined' || !searchablePages.length) return;
    const isIgnored = ['/login', '/logout', '/unauthorized', '/not-found', '/error'].some((p) => pathname.includes(p));
    if (isIgnored) return;

    const matchedPage = resolvePageFromUrl(pathname);
    if (!matchedPage) return;

    recordPageVisit(matchedPage);

    setRecentSearches((prev) => {
      if (prev.length > 0 && (prev[0].url === matchedPage.url || prev[0].key === matchedPage.key)) {
        return prev;
      }
      const updated = [
        matchedPage,
        ...prev.filter((item) => item.url !== matchedPage.url && item.key !== matchedPage.key),
      ].slice(0, 8);

      try {
        localStorage.setItem('tcl_recent_page_searches', JSON.stringify(updated));
      } catch {
        // ignore storage errors
      }
      return updated;
    });
  }, [pathname, searchablePages, resolvePageFromUrl, recordPageVisit]);

  // Backfill from navigation history stack (sessionStorage) on load
  useEffect(() => {
    if (typeof window === 'undefined' || !searchablePages.length) return;
    try {
      const navStack = JSON.parse(sessionStorage.getItem('nav_history_stack') || '[]');
      if (Array.isArray(navStack) && navStack.length > 0) {
        const resolvedFromStack = [...navStack]
          .reverse()
          .map((url) => resolvePageFromUrl(url))
          .filter(Boolean);

        if (resolvedFromStack.length > 0) {
          setRecentSearches((prev) => {
            const combined = [...prev];
            for (const item of resolvedFromStack) {
              if (!combined.some((c) => c.url === item.url || c.key === item.key)) {
                combined.push(item);
              }
            }
            const trimmed = combined.slice(0, 8);
            try {
              localStorage.setItem('tcl_recent_page_searches', JSON.stringify(trimmed));
            } catch {
              // ignore storage errors
            }
            return trimmed;
          });
        }
      }
    } catch {
      // ignore storage errors
    }
  }, [searchablePages, resolvePageFromUrl]);

  // Reset selected index when query or results change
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

    recordPageVisit(page);

    try {
      const updatedRecent = [
        page,
        ...recentSearches.filter((item) => item.url !== page.url && item.key !== page.key),
      ].slice(0, 8);
      setRecentSearches(updatedRecent);
      localStorage.setItem('tcl_recent_page_searches', JSON.stringify(updatedRecent));
    } catch {
      // ignore storage errors
    }

    setTimeout(() => {
      setIsOpen(false);
      setQuery('');
      setDebouncedQuery('');
      setIsSearching(false);
      setNavigatingItem(null);
      inputRef.current?.blur();
      mobileInputRef.current?.blur();
      router.push(page.url);
    }, 120);
  }, [recentSearches, router, startTransition, recordPageVisit]);

  const handleClearRecent = (e) => {
    e.stopPropagation();
    setRecentSearches([]);
    try {
      localStorage.removeItem('tcl_recent_page_searches');
    } catch {
      // ignore storage errors
    }
  };

  const filteredRecentSearches = useMemo(
    () => recentSearches.filter(canViewItem),
    [recentSearches, canViewItem]
  );

  const idleNavigableItems = useMemo(
    () => [...filteredRecentSearches, ...frequentPages],
    [filteredRecentSearches, frequentPages]
  );

  const activeNavigableList = debouncedQuery.trim() ? searchResults : idleNavigableItems;

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
      inputRef.current?.blur();
      mobileInputRef.current?.blur();
      return;
    }

    const total = activeNavigableList.length;
    if (total === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isOpen) setIsOpen(true);
      setSelectedIndex((prev) => (prev + 1) % total);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen) setIsOpen(true);
      setSelectedIndex((prev) => (prev - 1 + total) % total);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeNavigableList[selectedIndex]) {
        handleSelectPage(activeNavigableList[selectedIndex]);
      }
    }
  };

  // Scroll active item into view in whichever dropdown is currently visible
  useEffect(() => {
    const activeContainer =
      desktopResultsRef.current && desktopResultsRef.current.offsetParent !== null
        ? desktopResultsRef.current
        : mobileResultsRef.current;

    if (activeContainer) {
      const activeEl = activeContainer.querySelector(
        '.page-search-item.is-selected, .quick-jump-card.is-selected'
      );
      if (activeEl) {
        activeEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }
  }, [selectedIndex]);

  const handleClearQuery = (targetInputRef) => {
    setQuery('');
    setDebouncedQuery('');
    setIsSearching(false);
    setNavigatingItem(null);
    targetInputRef?.current?.focus();
  };

  const renderDropdownContent = (containerRef) => (
    <>
      <div className="page-search-body overflow-x-hidden" ref={containerRef}>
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
          ) : menuContext?.loading ? (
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
                      const itemIndex = searchResults.findIndex((it) => it.url === item.url && it.label === item.label);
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
                              {item.breadcrumbs.map((crumb, cIdx) => (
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

              {frequentPages.length > 0 && (
                <div className="page-search-group mt-2">
                  <div className="page-search-group-title d-flex justify-content-between align-items-center">
                    <span className="d-flex align-items-center gap-1">
                      <IconifyIcon icon="ri:flashlight-line" className="text-warning" />
                      <span>Quick Jump</span>
                    </span>
                    <span className="text-muted fs-12 fw-normal">Frequently used</span>
                  </div>
                  <div className="quick-jump-grid">
                    {frequentPages.map((item, idx) => {
                      const actualIdx = filteredRecentSearches.length + idx;
                      const isSelected = actualIdx === selectedIndex;
                      const isItemNavigating = navigatingItem?.url === item.url;

                      return (
                        <div
                          key={'frequent-' + item.url + idx}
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
                              <IconifyIcon icon={item.icon || 'ri:flashlight-line'} />
                            )}
                          </div>
                          <div className="quick-jump-details">
                            <div className="quick-jump-title">{item.label}</div>
                            <div className="quick-jump-module">{item.module || 'ERP'}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

      {/* Footer Shortcut Navigation Bar */}
      <div className="page-search-footer d-flex flex-row align-items-center justify-content-between">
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
          {query.trim() ? `${searchResults.length} ${searchResults.length === 1 ? 'result' : 'results'}` : null}
        </div>
      </div>
    </>
  );

  return (
    <div ref={wrapperRef} className="page-search-root">
      {/* Desktop (>= xl): Inline Topbar Search Input + Anchored Dropdown */}
      <div className="topbar-search-wrapper d-none d-xl-block">
        <div
          className={`topbar-search-box ${isOpen ? 'is-open' : ''}`}
          onClick={() => {
            setIsOpen(true);
            inputRef.current?.focus();
          }}
        >
          <span className="search-btn-icon">
            {isSearchActive || Boolean(navigatingItem) || menuContext?.loading ? (
              <Spinner animation="border" size="sm" variant="primary" className="search-input-spinner" />
            ) : (
              <IconifyIcon icon="ri:search-line" />
            )}
          </span>
          <input
            ref={inputRef}
            type="text"
            className="topbar-search-input"
            placeholder="Search pages, tabs, modules..."
            value={query}
            onFocus={() => setIsOpen(true)}
            onChange={(e) => {
              if (!isOpen) setIsOpen(true);
              handleInputChange(e);
            }}
            onKeyDown={handleKeyDown}
            role="combobox"
            aria-expanded={isOpen}
            aria-controls="page-search-results-listbox"
            aria-autocomplete="list"
            title={`Quick Page Finder (${isMac ? '⌘K' : 'Ctrl+K'})`}
          />
          {query ? (
            <button
              type="button"
              className="search-clear-btn"
              onClick={(e) => {
                e.stopPropagation();
                handleClearQuery(inputRef);
              }}
              title="Clear search"
            >
              <IconifyIcon icon="ri:close-circle-fill" />
            </button>
          ) : isOpen ? (
            <kbd
              className="search-modal-esc-hint"
              onClick={(e) => {
                e.stopPropagation();
                setIsOpen(false);
                inputRef.current?.blur();
              }}
            >
              ESC
            </kbd>
          ) : (
            <span className="search-btn-shortcut">
              <kbd>{isMac ? '⌘' : 'Ctrl'}</kbd>
              <kbd>K</kbd>
            </span>
          )}
        </div>

        {isOpen && (
          <div
            id="page-search-results-listbox"
            role="listbox"
            className="page-search-dropdown"
          >
            {renderDropdownContent(desktopResultsRef)}
          </div>
        )}
      </div>

      {/* Mobile & Tablet (< xl): Icon Trigger + Topbar-Anchored Dropdown */}
      <div className="topbar-item d-flex d-xl-none">
        <button
          type="button"
          className={`topbar-button ${isOpen ? 'active' : ''}`}
          onClick={() => setIsOpen((prev) => !prev)}
          title="Search pages"
          aria-expanded={isOpen}
        >
          <IconifyIcon icon="ri:search-line" className="fs-22" />
        </button>

        {isOpen && (
          <div className="page-search-mobile-dropdown d-xl-none" role="listbox">
            <div className="page-search-header d-flex flex-row align-items-center">
              {isSearchActive || Boolean(navigatingItem) || menuContext?.loading ? (
                <Spinner animation="border" size="sm" variant="primary" className="search-input-spinner me-1" />
              ) : (
                <IconifyIcon icon="ri:search-line" className="search-input-icon text-muted fs-20" />
              )}
              <input
                ref={mobileInputRef}
                type="text"
                className="page-search-input"
                placeholder="Search pages, tabs, modules..."
                value={query}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
              />
              {query ? (
                <button
                  type="button"
                  className="search-clear-btn"
                  onClick={() => handleClearQuery(mobileInputRef)}
                  title="Clear search"
                >
                  <IconifyIcon icon="ri:close-circle-fill" />
                </button>
              ) : (
                <kbd
                  className="search-modal-esc-hint"
                  onClick={() => {
                    setIsOpen(false);
                    mobileInputRef.current?.blur();
                  }}
                >
                  ESC
                </kbd>
              )}
            </div>
            {renderDropdownContent(mobileResultsRef)}
          </div>
        )}
      </div>
    </div>
  );
};

export default PageSearch;
