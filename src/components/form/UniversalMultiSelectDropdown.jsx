'use client';

import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Form, Badge, Spinner } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { useDropdownSource } from '@/services/dropdown/useDropdownSource';

/**
 * UniversalMultiSelectDropdown
 *
 * Enterprise-grade, reusable multi-select dropdown component:
 * - Persistent selected item caching: selected pills NEVER disappear when searching or paginating.
 * - Server-side async search & pagination support with built-in debouncing.
 * - In-menu search with instantaneous clear and loading states.
 * - Checkbox/checkmark visual state on every option (selected items stay visible & toggleable).
 * - Portal-rendered dropdown menu attached to closest modal or document.body to prevent clipping.
 * - Dynamic positioning with smart upward/downward flip detection.
 * - Fully compatible with light and dark themes.
 *
 * @param {object} props
 * @param {string} [props.label] - Field label above dropdown
 * @param {string} [props.placeholder='Select options...'] - Trigger placeholder
 * @param {string} [props.searchPlaceholder='Search...'] - Search input placeholder
 * @param {Array<{id: string|number, name: string, subtitle?: string, badgeText?: string, pills?: Array<{text: string, variant?: string}>, disabled?: boolean}>} [props.items=[]] - Available options
 * @param {Array<string|number>} [props.selectedIds=[]] - Array of selected IDs
 * @param {Function} [props.onToggle] - Callback (id: string) => void when item is toggled
 * @param {Function} [props.onSelectAll] - Callback (ids: string[], select: boolean) => void
 * @param {Function} [props.onChange] - Callback (selectedIds: string[], selectedItems: object[]) => void
 * @param {Function} [props.onSearchChange] - Debounced server search callback (searchTerm: string) => void
 * @param {Function} [props.fetchOptions] - Async options fetcher: ({ search, page, append }) => Promise<{ results: Array, hasMore: boolean }>
 * @param {any} [props.reloadKey] - Key or prop dependency to trigger internal reload
 * @param {boolean} [props.preserveSelectedInMenu=true] - Keep selected items visible in the dropdown menu even during remote search
 * @param {boolean} [props.loading=false] - Search or initial loading spinner
 * @param {boolean} [props.hasMore=false] - Flag if more items can be loaded
 * @param {Function} [props.onLoadMore] - Callback to load next page
 * @param {boolean} [props.loadMoreLoading=false] - Loading spinner for load more
 * @param {boolean} [props.disabled=false] - Disabled state
 * @param {string} [props.error] - Validation error message to display below
 * @param {boolean} [props.required=false] - Display required asterisk
 * @param {string} [props.emptyText='No options found'] - Text when list is empty
 * @param {string} [props.maxHeight='280px'] - Dropdown scroll container max height
 * @param {string|number} [props.maxTriggerHeight='120px'] - Selected pills trigger container max height (scrolls when exceeded)
 * @param {string} [props.type] - Registry lookup key ('employee', 'department', 'designation', etc.)
 * @param {Function} [props.utilsApi] - Utils API fetcher for Dropdown Registry
 * @param {string|number} [props.companyId] - Active company ID for Dropdown Registry
 * @param {Record<string, any>} [props.dependencies] - Additional filter dependencies
 * @param {Function} [props.formatOption] - Custom mapper (option, rawItem) => enrichedOption
 * @param {string} [props.className=''] - Additional CSS classes
 */
const UniversalMultiSelectDropdown = ({
  label = '',
  placeholder = 'Select options...',
  searchPlaceholder = 'Search...',
  items = [],
  selectedIds = [],
  initialSelectedItems = [],
  value = undefined,
  onToggle,
  onSelectAll,
  onChange,
  onSearchChange,
  type = null,
  utilsApi = null,
  companyId = null,
  dependencies = null,
  formatOption = null,
  fetchOptions = null,
  reloadKey = null,
  preserveSelectedInMenu = true,
  loading = false,
  hasMore = false,
  onLoadMore,
  loadMoreLoading = false,
  disabled = false,
  error = '',
  required = false,
  emptyText = 'No options found',
  maxHeight = '280px',
  maxTriggerHeight = '120px',
  showSelectedBadge = true,
  className = '',
  menuWidth = null,
  minMenuWidth = null,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [menuStyle, setMenuStyle] = useState({});
  const [openUpward, setOpenUpward] = useState(false);
  const [portalTarget, setPortalTarget] = useState(null);
  const [theme, setTheme] = useState('light');

  useEffect(() => {
    const applyTheme = () => {
      if (typeof document === 'undefined') return;
      const htmlTheme = document.documentElement.getAttribute('data-bs-theme');
      const bodyTheme = document.body?.getAttribute('data-bs-theme');
      setTheme(htmlTheme || bodyTheme || 'light');
    };
    applyTheme();

    const observer = new MutationObserver(applyTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-bs-theme'],
    });

    return () => observer.disconnect();
  }, []);

  const isDarkTheme = theme === 'dark';

  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const searchInputRef = useRef(null);
  const searchTimerRef = useRef(null);

  // 1. Persistent cache of selected items: guarantees pills & metadata never disappear across searches/pagination
  const selectedCacheRef = useRef(new Map());

  // Dropdown Registry Integration
  const dropdownSource = useDropdownSource(type, {
    utilsApi,
    companyId,
    dependencies,
    enabled: Boolean(type && utilsApi),
  });

  const activeFetchOptions = fetchOptions || (type && utilsApi ? dropdownSource.fetchOptions : null);
  const isAsync = typeof activeFetchOptions === 'function';

  // Normalize any option (from Dropdown Registry { value, label, raw } OR custom { id, name })
  const normalizeOption = useCallback(
    (item) => {
      if (!item) return item;
      const raw = item.raw || item || {};
      const id = String(
        item.id !== undefined && item.id !== null
          ? item.id
          : item.value !== undefined && item.value !== null
          ? item.value
          : item.employee_id !== undefined && item.employee_id !== null
          ? item.employee_id
          : item.employee_code !== undefined && item.employee_code !== null
          ? item.employee_code
          : raw.employee_id !== undefined && raw.employee_id !== null
          ? raw.employee_id
          : raw.employee_code !== undefined && raw.employee_code !== null
          ? raw.employee_code
          : raw.id !== undefined && raw.id !== null
          ? raw.id
          : ''
      );
      const empId =
        raw.employee_code ||
        item.employee_code ||
        raw.employee_id ||
        item.employee_id ||
        (id && !id.includes(' ') && id !== item.name ? id : '');

      const cleanName =
        item.employee_full_name ||
        raw.employee_full_name ||
        item.full_name ||
        raw.full_name ||
        [raw.employee_first_name, raw.employee_middle_name, raw.employee_last_name]
          .filter(Boolean)
          .join(' ') ||
        item.name ||
        raw.name;

      const baseName = String(
        item.name !== undefined && item.name !== null && !String(item.name).startsWith('Selected (')
          ? item.name
          : cleanName || (item.label !== undefined && item.label !== null ? item.label : id)
      );

      // Format name with ID if available (e.g. "Bilkis Ahmed (TCL88888)")
      const name =
        empId && !baseName.includes(String(empId)) && !baseName.startsWith('Selected (')
          ? `${baseName} (${empId})`
          : baseName;
      const designation =
        item.designation ||
        raw.designation_name ||
        raw.employee_designation__title ||
        raw.designation?.title ||
        '';
      const department = item.department || raw.department_name || raw.department?.name || '';
      const defaultSubtitle = [designation, department].filter(Boolean).join(' • ');
      const defaultBadge =
        item.badgeText ||
        raw.employee_code ||
        item.employee_code ||
        ((item.employee_id || raw.employee_id || id) && String(item.employee_id || raw.employee_id || id) !== String(name)
          ? `${item.employee_id || raw.employee_id || id}`
          : '');

      const base = {
        ...item,
        id,
        name,
        subtitle: item.subtitle !== undefined ? item.subtitle : defaultSubtitle,
        badgeText: defaultBadge,
        pills: item.pills,
        raw,
      };

      return formatOption ? formatOption(base, raw) : base;
    },
    [formatOption]
  );

  const [asyncItems, setAsyncItems] = useState([]);
  const [asyncLoading, setAsyncLoading] = useState(false);
  const [asyncLoadingMore, setAsyncLoadingMore] = useState(false);
  const [asyncPage, setAsyncPage] = useState(1);
  const [asyncHasMore, setAsyncHasMore] = useState(false);
  const [asyncTotalCount, setAsyncTotalCount] = useState(null);
  const asyncNextUrlRef = useRef(null);
  const hasLoadedAsyncRef = useRef(false);

  const normalizedPassedItems = useMemo(
    () => (items || []).map(normalizeOption),
    [items, normalizeOption]
  );

  const effectiveItems = isAsync ? asyncItems : normalizedPassedItems;
  const effectiveLoading = isAsync
    ? asyncLoading
    : loading || Boolean(type && utilsApi && dropdownSource.isLoading);
  const effectiveLoadingMore = isAsync ? asyncLoadingMore : loadMoreLoading;
  const effectiveHasMore = isAsync
    ? asyncHasMore
    : hasMore || Boolean(type && utilsApi && dropdownSource.hasMore);

  const rawSelection = value !== undefined ? value : selectedIds;
  const currentSelectedIds = useMemo(() => {
    if (!rawSelection) return [];
    if (Array.isArray(rawSelection)) return rawSelection.map((id) => String(id?.id ?? id?.value ?? id));
    return [String(rawSelection?.id ?? rawSelection?.value ?? rawSelection)];
  }, [rawSelection]);

  const resolvedLabel = label !== undefined && label !== '' ? label : (type ? dropdownSource.config?.label : '');
  const cleanLabel = (resolvedLabel || '')
    .replace(/\s*\(optional\)\s*/i, '')
    .replace(/\s*\(required\)\s*/i, '')
    .trim();

  const resolvedPlaceholder =
    placeholder !== 'Select options...'
      ? placeholder
      : (type ? dropdownSource.config?.placeholder : '') || placeholder;
  const resolvedSearchPlaceholder =
    searchPlaceholder && searchPlaceholder !== 'Search...'
      ? searchPlaceholder
      : (cleanLabel ? `Search ${cleanLabel.toLowerCase()}...` : 'Search options...');
  const resolvedEmptyText =
    emptyText !== 'No options found'
      ? emptyText
      : (!companyId && Boolean(dropdownSource.config?.requiresCompany)
        ? 'Please select a company first.'
        : `No ${String(cleanLabel || type || 'options').toLowerCase()} found.`);

  // Pre-seed persistent cache synchronously with initialSelectedItems & items
  const seedItems = useMemo(() => [
    ...(Array.isArray(initialSelectedItems) ? initialSelectedItems : []),
    ...(Array.isArray(items) ? items : []),
  ], [initialSelectedItems, items]);

  seedItems.forEach((rawItem) => {
    if (!rawItem) return;
    const normalized = normalizeOption(rawItem);
    if (normalized && normalized.id && !selectedCacheRef.current.has(String(normalized.id))) {
      selectedCacheRef.current.set(String(normalized.id), normalized);
    }
  });

  // Update persistent cache whenever incoming, initial, or fetched items change
  useEffect(() => {
    seedItems.forEach((rawItem) => {
      if (!rawItem) return;
      const normalized = normalizeOption(rawItem);
      if (normalized && normalized.id) {
        selectedCacheRef.current.set(String(normalized.id), normalized);
      }
    });
    if (Array.isArray(effectiveItems)) {
      effectiveItems.forEach((item) => {
        if (item && item.id !== undefined && item.id !== null) {
          selectedCacheRef.current.set(String(item.id), item);
        }
      });
    }
  }, [seedItems, effectiveItems, normalizeOption]);

  // Set of selected string IDs for O(1) checks
  const selectedSet = useMemo(() => {
    return new Set(currentSelectedIds);
  }, [currentSelectedIds]);

  // Resolve all currently selected item objects from current items OR persistent cache
  const selectedItemsList = useMemo(() => {
    return currentSelectedIds.map((strId) => {
      const cached = selectedCacheRef.current.get(strId);
      if (cached) return cached;
      const foundInItems = (effectiveItems || []).find((i) => String(i.id) === strId);
      if (foundInItems) {
        selectedCacheRef.current.set(strId, foundInItems);
        return foundInItems;
      }
      const foundInSeed = seedItems.map(normalizeOption).find((i) => String(i?.id) === strId);
      if (foundInSeed) {
        selectedCacheRef.current.set(strId, foundInSeed);
        return foundInSeed;
      }
      return { id: strId, name: `Selected (${strId})` };
    });
  }, [currentSelectedIds, effectiveItems, seedItems, normalizeOption]);

  // Reusable async data fetcher
  const loadAsyncData = useCallback(
    async (searchTerm = '', page = 1, append = false) => {
      if (!activeFetchOptions) return;
      if (append) {
        setAsyncLoadingMore(true);
      } else {
        setAsyncLoading(true);
      }
      try {
        let res;
        const nextUrlParam = append ? asyncNextUrlRef.current : null;
        if (activeFetchOptions.length > 1) {
          res = await activeFetchOptions(searchTerm, page, nextUrlParam);
        } else {
          res = await activeFetchOptions({ search: searchTerm, page, append, nextUrl: nextUrlParam });
        }

        const rawResults =
          res?.results ||
          (Array.isArray(res?.options) ? res.options : Array.isArray(res) ? res : []);
        const newResults = rawResults.map(normalizeOption);
        const nextUrl = res?.next || null;
        const hasNext = newResults.length > 0 && Boolean(res?.hasMore ?? nextUrl);

        if (res?.count !== undefined && typeof res.count === 'number') {
          setAsyncTotalCount(res.count);
        }

        asyncNextUrlRef.current = nextUrl;

        // Pre-cache all incoming results
        if (Array.isArray(newResults)) {
          newResults.forEach((item) => {
            if (item && item.id !== undefined && item.id !== null) {
              selectedCacheRef.current.set(String(item.id), item);
            }
          });
        }

        setAsyncItems((prev) => {
          if (append) {
            const existingIds = new Set(prev.map((i) => String(i.id)));
            const filteredNew = newResults.filter((i) => !existingIds.has(String(i.id)));
            return [...prev, ...filteredNew];
          }
          return newResults;
        });

        setAsyncPage(page);
        setAsyncHasMore(hasNext);
      } catch (err) {
        console.error('UniversalMultiSelectDropdown fetchOptions error:', err);
      } finally {
        setAsyncLoading(false);
        setAsyncLoadingMore(false);
      }
    },
    [activeFetchOptions, normalizeOption]
  );

  // Fetch initial data when dropdown opens
  useEffect(() => {
    if (isAsync && isOpen && !hasLoadedAsyncRef.current) {
      hasLoadedAsyncRef.current = true;
      loadAsyncData('', 1, false);
    }
  }, [isOpen, isAsync, loadAsyncData]);

  // Reload data if reloadKey changes
  const prevReloadKeyRef = useRef(reloadKey);
  useEffect(() => {
    if (prevReloadKeyRef.current !== reloadKey) {
      prevReloadKeyRef.current = reloadKey;
      hasLoadedAsyncRef.current = false;
      asyncNextUrlRef.current = null;
      setAsyncTotalCount(null);
      if (isAsync) {
        if (isOpen) {
          hasLoadedAsyncRef.current = true;
          loadAsyncData('', 1, false);
        } else {
          setAsyncItems([]);
          setAsyncPage(1);
          setAsyncHasMore(false);
        }
      }
    }
  }, [reloadKey, isAsync, isOpen, loadAsyncData]);

  // Visible options calculation with client filtering and preserveSelectedInMenu support
  const visibleOptions = useMemo(() => {
    let baseList = effectiveItems || [];

    // Client-side search filtering if no server search or async fetcher
    if (!isAsync && !onSearchChange) {
      const q = (search || '').trim().toLowerCase();
      if (q) {
        baseList = baseList.filter((item) => {
          const nameMatch = String(item.name || '').toLowerCase().includes(q);
          const subtitleMatch = String(item.subtitle || '').toLowerCase().includes(q);
          const badgeMatch = String(item.badgeText || '').toLowerCase().includes(q);
          const idMatch = String(item.id || '').toLowerCase().includes(q);
          const pillsMatch = (item.pills || []).some((p) =>
            String(p.text || '').toLowerCase().includes(q)
          );
          return nameMatch || subtitleMatch || badgeMatch || idMatch || pillsMatch;
        });
      }
    }

    // Preserve any currently selected items at the top if they are missing from search results
    if (preserveSelectedInMenu && currentSelectedIds && currentSelectedIds.length > 0) {
      const baseIds = new Set(baseList.map((i) => String(i.id)));
      const preserved = [];
      currentSelectedIds.forEach((strId) => {
        if (!baseIds.has(strId)) {
          const cached = selectedCacheRef.current.get(strId);
          if (cached) {
            preserved.push(cached);
          }
        }
      });
      if (preserved.length > 0) {
        return [...preserved, ...baseList];
      }
    }

    return baseList;
  }, [effectiveItems, isAsync, onSearchChange, search, preserveSelectedInMenu, currentSelectedIds]);

  // 2. Portal & Positioning Logic
  const calculatePosition = useCallback(() => {
    if (!triggerRef.current) return;

    const rect = triggerRef.current.getBoundingClientRect();
    const viewportPadding = 8;
    const preferredMenuHeight = 390;
    const spaceBelow = window.innerHeight - rect.bottom - viewportPadding;
    const spaceAbove = rect.top - viewportPadding;
    const shouldOpenUpward = spaceBelow < preferredMenuHeight && spaceAbove > spaceBelow;
    setOpenUpward(shouldOpenUpward);

    const maxAvailableHeight = Math.max(160, (shouldOpenUpward ? spaceAbove : spaceBelow) - 10);
    const computedMaxHeight = Math.min(preferredMenuHeight, maxAvailableHeight);
    const clientWidth = document.documentElement.clientWidth;
    const isMobile = clientWidth < 768;

    // 1. Determine target menu width
    let targetWidth;
    if (menuWidth === 'trigger') {
      targetWidth = rect.width;
    } else if (typeof menuWidth === 'number' && menuWidth > 0) {
      targetWidth = menuWidth;
    } else if (typeof menuWidth === 'string' && /^\d+px$/.test(menuWidth)) {
      targetWidth = parseInt(menuWidth, 10);
    } else if (minMenuWidth !== null && minMenuWidth !== undefined) {
      targetWidth = Math.max(rect.width, minMenuWidth);
    } else if (isMobile) {
      // On mobile screens, match trigger width if reasonably wide (>= 200px)
      // for a clean, flush appearance inside modals and cards without hanging outside.
      // If trigger is unusually narrow (< 200px), expand up to comfortable readable width.
      targetWidth = rect.width >= 200
        ? rect.width
        : Math.max(rect.width, Math.min(280, clientWidth - 2 * viewportPadding));
    } else {
      // On desktop, maintain a minimum readable width of 280px or the trigger's width
      targetWidth = Math.max(rect.width, 280);
    }

    // Clamp targetWidth to available screen width
    targetWidth = Math.min(targetWidth, clientWidth - 2 * viewportPadding);

    // 2. Determine left position
    let left = rect.left;

    // If aligning to rect.left would overflow the right viewport edge:
    if (left + targetWidth > clientWidth - viewportPadding) {
      // Align to the right edge of the trigger, but stay inside viewport padding
      const rightAlignedLeft = rect.right - targetWidth;
      left = Math.min(rightAlignedLeft, clientWidth - viewportPadding - targetWidth);
    }

    // CRITICAL: Ensure left edge never goes below viewportPadding (never hangs off left edge of screen/modal)
    left = Math.max(viewportPadding, left);

    // If left + targetWidth still overflows right edge, fit exactly into available space
    if (left + targetWidth > clientWidth - viewportPadding) {
      targetWidth = Math.max(rect.width, clientWidth - viewportPadding - left);
    }

    setMenuStyle({
      position: 'fixed',
      top: shouldOpenUpward ? 'auto' : `${rect.bottom + 6}px`,
      bottom: shouldOpenUpward ? `${window.innerHeight - rect.top + 6}px` : 'auto',
      left: `${Math.floor(left)}px`,
      width: `${Math.floor(targetWidth)}px`,
      minWidth: `${Math.floor(targetWidth)}px`,
      maxWidth: `${Math.floor(clientWidth - 2 * viewportPadding)}px`,
      zIndex: 1065,
      maxHeight: `${Math.floor(computedMaxHeight)}px`,
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column',
    });
  }, [menuWidth, minMenuWidth]);

  const toggleDropdown = useCallback(() => {
    if (disabled) return;
    if (!isOpen) {
      calculatePosition();
    }
    setIsOpen((prev) => !prev);
  }, [disabled, isOpen, calculatePosition]);

  useEffect(() => {
    if (!isOpen) return;
    if (typeof document !== 'undefined') {
      const modalParent = triggerRef.current?.closest('.modal');
      setPortalTarget(modalParent || document.body);
    }
    calculatePosition();

    const focusTimer = setTimeout(() => {
      searchInputRef.current?.focus({ preventScroll: true });
    }, 50);

    const handleScrollOrResize = (e) => {
      if (menuRef.current && e?.target instanceof Node && menuRef.current.contains(e.target)) return;
      calculatePosition();
    };

    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);

    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
    };
  }, [isOpen, calculatePosition]);

  // Click outside listener
  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e) => {
      const target = e?.target instanceof Node ? e.target : null;
      if (!target) return;
      if (
        triggerRef.current &&
        !triggerRef.current.contains(target) &&
        menuRef.current &&
        !menuRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  // 3. Selection Handlers
  const handleItemClick = (item) => {
    if (disabled || item.disabled) return;
    const idStr = String(item.id);

    // Cache item object
    selectedCacheRef.current.set(idStr, item);

    if (onToggle) {
      onToggle(idStr);
    }

    if (onChange) {
      const nextIds = selectedSet.has(idStr)
        ? currentSelectedIds.filter((id) => id !== idStr)
        : [...currentSelectedIds, idStr];
      const nextItems = nextIds.map(
        (id) => selectedCacheRef.current.get(String(id)) || { id, name: String(id) }
      );
      onChange(nextIds, nextItems);
    }
  };

  const handleRemovePill = (e, id) => {
    e.stopPropagation();
    if (disabled) return;
    const idStr = String(id);
    if (onToggle) {
      onToggle(idStr);
    }
    if (onChange) {
      const nextIds = currentSelectedIds.filter((item) => item !== idStr);
      const nextItems = nextIds.map(
        (i) => selectedCacheRef.current.get(String(i)) || { id: i, name: String(i) }
      );
      onChange(nextIds, nextItems);
    }
  };

  const handleBulkSelect = (select) => {
    if (disabled) return;
    const targetIds = visibleOptions.filter((i) => !i.disabled).map((i) => String(i.id));

    // Cache all visible items
    visibleOptions.forEach((item) => {
      if (item && item.id !== undefined) {
        selectedCacheRef.current.set(String(item.id), item);
      }
    });

    if (onSelectAll) {
      onSelectAll(targetIds, select);
    } else if (onChange) {
      let nextIds;
      if (select) {
        nextIds = Array.from(new Set([...currentSelectedIds, ...targetIds]));
      } else {
        const targetSet = new Set(targetIds);
        nextIds = currentSelectedIds.filter((id) => !targetSet.has(id));
      }
      const nextItems = nextIds.map(
        (id) => selectedCacheRef.current.get(id) || { id, name: id }
      );
      onChange(nextIds, nextItems);
    } else if (onToggle) {
      targetIds.forEach((id) => {
        const isSelected = selectedSet.has(id);
        if ((select && !isSelected) || (!select && isSelected)) {
          onToggle(id);
        }
      });
    }
  };

  const handleSearchInputChange = (e) => {
    const val = e.target.value;
    setSearch(val);
    asyncNextUrlRef.current = null;
    if (isAsync) {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
      setAsyncLoading(true);
      searchTimerRef.current = setTimeout(() => {
        loadAsyncData(val, 1, false);
      }, 300);
    } else if (onSearchChange) {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
      searchTimerRef.current = setTimeout(() => {
        onSearchChange(val);
      }, 300);
    }
  };

  const handleClearSearch = () => {
    setSearch('');
    asyncNextUrlRef.current = null;
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    if (isAsync) {
      loadAsyncData('', 1, false);
    } else if (onSearchChange) {
      onSearchChange('');
    }
  };

  const handleLoadMoreClick = (e) => {
    e.stopPropagation();
    if (isAsync) {
      if (effectiveLoadingMore || !effectiveHasMore) return;
      loadAsyncData(search, asyncPage + 1, true);
    } else {
      onLoadMore?.();
    }
  };

  // Determine if visible items are all selected or none selected
  const allVisibleSelected = useMemo(() => {
    if (visibleOptions.length === 0) return false;
    return visibleOptions.every((item) => selectedSet.has(String(item.id)));
  }, [visibleOptions, selectedSet]);

  const anyVisibleSelected = useMemo(() => {
    return visibleOptions.some((item) => selectedSet.has(String(item.id)));
  }, [visibleOptions, selectedSet]);

  // 4. Dropdown Menu Content
  const menuContent = (
    <div
      ref={menuRef}
      className="dropdown-menu-box border rounded-3 p-2 shadow-lg"
      style={{
        ...menuStyle,
        backgroundColor: 'var(--bs-card-bg, #fff)',
        color: 'var(--bs-body-color, #212529)',
        borderColor: isDarkTheme ? 'rgba(255, 255, 255, 0.12)' : 'var(--bs-border-color, #e2e8f0)',
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <style>{`
        .ums-scroll::-webkit-scrollbar {
          width: 5px;
        }
        .ums-scroll::-webkit-scrollbar-track {
          background: transparent;
        }
        .ums-scroll::-webkit-scrollbar-thumb {
          background-color: ${isDarkTheme ? 'rgba(255, 255, 255, 0.15)' : 'rgba(0, 0, 0, 0.15)'};
          border-radius: 10px;
        }
        .ums-scroll::-webkit-scrollbar-thumb:hover {
          background-color: ${isDarkTheme ? 'rgba(255, 255, 255, 0.25)' : 'rgba(0, 0, 0, 0.25)'};
        }
        .ums-option-row {
          padding: 8px 10px;
          border-radius: 6px;
          cursor: pointer;
          transition: background-color 0.12s ease;
        }
        .ums-option-row:hover:not(.ums-disabled) {
          background-color: ${isDarkTheme ? 'rgba(255, 255, 255, 0.05)' : '#f8fafc'};
        }
        .ums-option-row.ums-selected {
          background-color: ${isDarkTheme ? 'rgba(96, 75, 235, 0.12)' : 'rgba(96, 75, 235, 0.08)'};
        }
      `}</style>

      {/* Search Input Box */}
      <div className="search-box-wrapper mb-2 position-relative d-flex align-items-center">
        {effectiveLoading ? (
          <Spinner
            animation="border"
            size="sm"
            variant="primary"
            className="position-absolute ms-2.5"
            style={{ width: '14px', height: '14px', borderWidth: '2px', left: '4px' }}
          />
        ) : (
          <IconifyIcon
            icon="solar:magnifer-broken"
            className="position-absolute ms-2.5 text-muted opacity-75"
            style={{ left: '4px', fontSize: '16px' }}
          />
        )}
        <Form.Control
          ref={searchInputRef}
          className="form-control form-control-sm ps-4 pe-4"
          placeholder={resolvedSearchPlaceholder}
          value={search}
          onChange={handleSearchInputChange}
          onKeyDown={(e) => e.stopPropagation()}
          disabled={disabled}
          style={{
            height: '36px',
            fontSize: '13px',
            borderRadius: '6px',
            backgroundColor: isDarkTheme ? 'rgba(255, 255, 255, 0.05)' : '#f8fafc',
            border: isDarkTheme ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid #e2e8f0',
          }}
        />
        {search && (
          <button
            type="button"
            className="btn btn-link btn-sm position-absolute text-muted p-0 text-decoration-none"
            style={{ right: '10px', top: '50%', transform: 'translateY(-50%)' }}
            onClick={handleClearSearch}
            disabled={disabled}
            aria-label="Clear search"
          >
            <IconifyIcon icon="solar:close-circle-broken" className="fs-16" />
          </button>
        )}
      </div>

      {/* Subheader: Option Count & Bulk Select */}
      <div
        className="d-flex align-items-center justify-content-between mb-2 px-2.5 py-1.5 rounded-2 fs-11 fw-medium"
        style={{
          backgroundColor: isDarkTheme ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.02)',
          border: isDarkTheme ? '1px solid rgba(255, 255, 255, 0.06)' : '1px solid var(--bs-border-color, #f1f5f9)',
          color: isDarkTheme ? '#94a3b8' : '#64748b',
        }}
      >
        <span>
          {search
            ? `Found ${visibleOptions.length} matching`
            : asyncTotalCount
            ? `Showing ${visibleOptions.length} of ${asyncTotalCount} options`
            : `Showing ${visibleOptions.length} option${visibleOptions.length !== 1 ? 's' : ''}`}
        </span>
        <div className="d-flex align-items-center gap-2">
          {!allVisibleSelected && visibleOptions.length > 0 && (
            <button
              type="button"
              className="btn btn-link btn-sm p-0 text-primary text-decoration-none fs-11 fw-medium"
              onClick={() => handleBulkSelect(true)}
              disabled={disabled}
            >
              Select All
            </button>
          )}
          {!allVisibleSelected && anyVisibleSelected && <span className="opacity-50">·</span>}
          {anyVisibleSelected && (
            <button
              type="button"
              className="btn btn-link btn-sm p-0 text-muted text-decoration-none fs-11 fw-medium hover-text-danger"
              onClick={() => handleBulkSelect(false)}
              disabled={disabled}
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Options Scrollable List */}
      <div
        className="scrollable-list-container ums-scroll flex-grow-1"
        style={{
          minHeight: 0,
          maxHeight: maxHeight || '280px',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '2px',
          paddingBottom: '8px',
        }}
      >
        {visibleOptions.length > 0 ? (
          visibleOptions.map((item) => {
            const isSelected = selectedSet.has(String(item.id));
            const isItemDisabled = disabled || item.disabled;
            const cleanBadge = (item.badgeText || '')
              .replace(/^ID:\s*/i, '')
              .trim();

            return (
              <div
                key={String(item.id)}
                onClick={() => handleItemClick(item)}
                className={`d-flex align-items-center justify-content-between ums-option-row ${
                  isSelected ? 'ums-selected' : ''
                } ${isItemDisabled ? 'ums-disabled' : ''}`}
                style={{
                  cursor: isItemDisabled ? 'not-allowed' : 'pointer',
                  opacity: isItemDisabled ? 0.6 : 1,
                  userSelect: 'none',
                }}
              >
                <div
                  className="d-flex align-items-center overflow-hidden flex-grow-1 min-w-0"
                  style={{ gap: '10px' }}
                >
                  {/* Clean SVG Checkbox */}
                  <div
                    className="flex-shrink-0 d-flex align-items-center justify-content-center"
                    style={{
                      width: '18px',
                      height: '18px',
                      marginRight: '2px',
                      borderRadius: '4px',
                      border: isSelected
                        ? '1.5px solid var(--bs-primary, #604beb)'
                        : isDarkTheme
                        ? '1.5px solid rgba(255, 255, 255, 0.25)'
                        : '1.5px solid #cbd5e1',
                      backgroundColor: isSelected ? 'var(--bs-primary, #604beb)' : 'transparent',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {isSelected && (
                      <svg
                        width="10"
                        height="8"
                        viewBox="0 0 10 8"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="M1 4L3.8 6.8L9 1.2"
                          stroke="#ffffff"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                  </div>

                  {/* Option Text Content */}
                  <div className="overflow-hidden flex-grow-1 min-w-0">
                    <div
                      className={`fs-13 text-truncate ${
                        isSelected ? 'fw-semibold text-primary' : 'fw-medium text-body'
                      }`}
                      style={{ lineHeight: 1.35 }}
                    >
                      {item.name}
                    </div>

                    {(cleanBadge || item.subtitle || (item.pills && item.pills.length > 0)) && (
                      <div
                        className="d-flex align-items-center flex-wrap fs-11 text-muted"
                        style={{ gap: '4px', marginTop: '2px', lineHeight: 1.25 }}
                      >
                        {cleanBadge && !item.name?.includes(cleanBadge) && (
                          <span className="fw-medium text-secondary">{cleanBadge}</span>
                        )}
                        {cleanBadge && !item.name?.includes(cleanBadge) && item.subtitle && (
                          <span className="opacity-50">·</span>
                        )}
                        {item.subtitle && (
                          <span className="text-truncate" style={{ maxWidth: '280px' }}>
                            {item.subtitle}
                          </span>
                        )}
                        {(item.pills || []).map((pill, idx) => (
                          <span
                            key={`${item.id}-pill-${idx}`}
                            className={`badge bg-${pill.variant || 'warning'}-subtle text-${pill.variant || 'warning'} border border-${pill.variant || 'warning'}-subtle rounded-pill ms-1`}
                            style={{ padding: '1px 6px', fontSize: '10px', fontWeight: 500 }}
                          >
                            {pill.text}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="text-center py-4 text-muted fs-12">
            {effectiveLoading ? (
              <div className="d-flex align-items-center justify-content-center gap-2">
                <Spinner animation="border" size="sm" variant="primary" />
                <span>Loading options...</span>
              </div>
            ) : (
              resolvedEmptyText
            )}
          </div>
        )}

        {/* Load More Button for Infinite Pagination */}
        {effectiveHasMore && (
          <div className="pt-2 pb-2 px-1 text-center flex-shrink-0" style={{ marginBottom: '4px' }}>
            <button
              type="button"
              className="btn btn-sm w-100 py-1.5 d-flex align-items-center justify-content-center gap-2 border rounded-2"
              style={{
                backgroundColor: isDarkTheme ? 'rgba(255, 255, 255, 0.04)' : 'rgba(0, 0, 0, 0.02)',
                borderColor: isDarkTheme ? 'rgba(255, 255, 255, 0.1)' : 'var(--bs-border-color, #e2e8f0)',
                color: isDarkTheme ? '#cbd5e1' : '#475569',
                fontSize: '12px',
                fontWeight: 500,
                transition: 'all 0.15s ease',
              }}
              disabled={effectiveLoadingMore || disabled}
              onClick={handleLoadMoreClick}
            >
              {effectiveLoadingMore ? (
                <>
                  <Spinner animation="border" size="sm" style={{ width: '13px', height: '13px', borderWidth: '2px' }} />
                  <span>Loading more options...</span>
                </>
              ) : (
                <>
                  <IconifyIcon icon="solar:alt-arrow-down-broken" className="fs-14" />
                  <span>
                    Load more options
                    {asyncTotalCount && visibleOptions.length < asyncTotalCount
                      ? ` (${asyncTotalCount - visibleOptions.length} remaining)`
                      : ''}
                  </span>
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className={`universal-multi-select-dropdown ${className}`}>
      {/* Label and Selected Counter Badge Header */}
      {resolvedLabel && (
        <div className="d-flex align-items-center justify-content-between mb-1">
          <Form.Label className="fs-12 fw-medium text-body mb-0">
            {resolvedLabel} {required && <span className="text-danger">*</span>}
          </Form.Label>
          {showSelectedBadge && (
            <Badge bg="primary-subtle" className="text-primary border border-primary-subtle fs-11 px-2 py-0.5">
              Selected: {currentSelectedIds.length}
            </Badge>
          )}
        </div>
      )}

      {/* Main Trigger Box with Inline Pills */}
      <style>{`
        .ums-trigger-scroll::-webkit-scrollbar {
          width: 5px;
        }
        .ums-trigger-scroll::-webkit-scrollbar-track {
          background: transparent;
        }
        .ums-trigger-scroll::-webkit-scrollbar-thumb {
          background-color: ${isDarkTheme ? 'rgba(255, 255, 255, 0.18)' : 'rgba(0, 0, 0, 0.18)'};
          border-radius: 10px;
        }
        .ums-trigger-scroll::-webkit-scrollbar-thumb:hover {
          background-color: ${isDarkTheme ? 'rgba(255, 255, 255, 0.28)' : 'rgba(0, 0, 0, 0.28)'};
        }
      `}</style>
      <div
        ref={triggerRef}
        className={`form-control d-flex align-items-center justify-content-between flex-wrap gap-1.5 ${
          disabled ? 'bg-light text-muted' : ''
        } ${error ? 'is-invalid border-danger' : ''}`}
        onClick={toggleDropdown}
        style={{
          minHeight: '38px',
          padding: '6px 36px 6px 12px',
          borderRadius: '8px',
          border: '1px solid var(--bs-border-color)',
          cursor: disabled ? 'not-allowed' : 'pointer',
          position: 'relative',
          borderColor: isOpen
            ? 'var(--bs-primary, #604beb)'
            : error
            ? '#ef4444'
            : 'var(--bs-border-color)',
          boxShadow: isOpen ? '0 0 0 0.15rem rgba(96, 75, 235, 0.15)' : 'none',
          transition: 'all 0.15s ease',
        }}
      >
        <div
          className="d-flex flex-wrap align-items-center min-w-0 flex-grow-1 ums-trigger-scroll"
          style={{
            gap: '4px',
            maxHeight: maxTriggerHeight,
            overflowY: maxTriggerHeight ? 'auto' : 'visible',
          }}
        >
          {selectedItemsList.length === 0 ? (
            <span className="fs-13 text-muted">{resolvedPlaceholder}</span>
          ) : (
            selectedItemsList.map((item) => (
              <span
                key={String(item.id)}
                className="selection-pill-item animate-scale-in"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '3px 8px 3px 10px',
                  borderRadius: '9999px',
                  fontSize: '12px',
                  fontWeight: 500,
                  lineHeight: 1.2,
                  backgroundColor: isDarkTheme ? 'rgba(59, 130, 246, 0.16)' : 'rgba(96, 75, 235, 0.08)',
                  border: isDarkTheme ? '1px solid rgba(59, 130, 246, 0.35)' : '1px solid rgba(96, 75, 235, 0.25)',
                  color: isDarkTheme ? '#93c5fd' : '#604beb',
                  margin: '1px 2px',
                  transition: 'all 0.15s ease-in-out',
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <span className="text-truncate" style={{ maxWidth: '260px', color: 'inherit' }} title={item.name}>
                  {item.name}
                </span>
                {!disabled && (
                  <span
                    className="d-flex align-items-center justify-content-center"
                    style={{
                      cursor: 'pointer',
                      color: 'inherit',
                      opacity: 0.75,
                      marginLeft: '2px',
                      transition: 'all 0.15s ease',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.opacity = '1';
                      e.currentTarget.style.color = '#ef4444';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.opacity = '0.75';
                      e.currentTarget.style.color = 'inherit';
                    }}
                    onClick={(e) => handleRemovePill(e, item.id)}
                    aria-label={`Remove ${item.name}`}
                  >
                    <IconifyIcon icon="solar:close-circle-broken" className="fs-14" />
                  </span>
                )}
              </span>
            ))
          )}
        </div>

        {/* Right Toggle Arrow Icon */}
        <div
          className="d-flex align-items-center position-absolute"
          style={{ right: '10px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
        >
          <IconifyIcon
            icon={isOpen ? 'solar:alt-arrow-up-broken' : 'solar:alt-arrow-down-broken'}
            className="text-muted fs-16"
          />
        </div>
      </div>

      {/* Validation Error Message */}
      {error && <div className="text-danger fs-12 mt-1">{error}</div>}

      {/* Dropdown Menu Portal */}
      {isOpen &&
        (typeof document !== 'undefined'
          ? createPortal(menuContent, portalTarget || document.body)
          : menuContent)}
    </div>
  );
};

export default UniversalMultiSelectDropdown;
