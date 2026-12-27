import React, { useState, useMemo, useEffect, useCallback, useRef, useId } from 'react'
import { Form } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { createPortal } from 'react-dom'
import useOpt from '@/hooks/useOpt'
import { getStatusVariant } from '@/components/ui/StatusBadge'

const UniversalSearchableDropdown = ({
  className = '',
  options = [],
  value = null,
  onChange,
  onValueChange = null,
  emitRawValue = false,
  placeholder = 'Select...',
  name = 'dropdown',
  label = null,
  labelKey = 'label',
  valueKey = 'value',
  isMulti = false,
  isInvalid = false,
  required = false,
  disabled = false,
  icon = 'solar:user-broken',
  showIcon = false,
  showAssignedToggle = false,
  assignedFilterKey = 'isAssigned',
  searchByBothKeys = true,
  showLabelAndValue = false,
  renderInPortal = true,
  portalTarget = null,
  compact = false,
  hideSelectedOption = false,
  hidePlaceholderOption = false,
  style = {},
  truncateLength = 35,
  onSearchChange = null,
  emptyPlaceholder = null,
  loading = false,
  serverSearch = false,
  searchable = true,
  isClearable = true,
  size = null,
  textAlign = 'left',
  hasMore = false,
  loadingMore = false,
  onLoadMore = null,
  fetchOptions = null,
  skipInitialFetch = false,
  initialOption = null,
  initialLabel = null,
  nextUrl = null,
  totalCount = null,
  menuWidth = null,
  minMenuWidth = null,
  ariaLabel = null,
  'aria-label': ariaLabelProp = null,
  ariaLabelledBy = null,
  'aria-labelledby': ariaLabelledByProp = null,
}) => {
  const dropdownRef = useRef(null)
  const controlRef = useRef(null)
  const menuRef = useRef(null)
  const loadMoreBtnRef = useRef(null)
  const optionRefs = useRef([])
  const listboxId = useId()
  const labelId = useId()

  const formattedPlaceholder = useMemo(() => {
    if (typeof placeholder !== 'string') return placeholder
    return placeholder
      .split(' ')
      .map((word) => {
        if (!word) return ''
        return word.charAt(0).toUpperCase() + word.slice(1)
      })
      .join(' ')
  }, [placeholder])

  const [menuStyle, setMenuStyle] = useState({})
  const [openUpward, setOpenUpward] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const [searchTerm, setSearchTerm] = useState('')
  const [showAssigned, setShowAssigned] = useState('all')
  const [theme, setTheme] = useState('light')
  const [resolvedPortalTarget, setResolvedPortalTarget] = useState(null)

  const [localOptions, setLocalOptions] = useState([])
  const [localLoading, setLocalLoading] = useState(false)
  const [localLoadingMore, setLocalLoadingMore] = useState(false)
  const [localPage, setLocalPage] = useState(1)
  const [localHasMore, setLocalHasMore] = useState(false)
  const [localNextUrl, setLocalNextUrl] = useState(null)
  const [localTotalCount, setLocalTotalCount] = useState(typeof totalCount === 'number' ? totalCount : null)
  const searchTimer = useRef(null)
  const isSelectingRef = useRef(false)
  const lastSelectedRef = useRef(null)

  const rawMappedOptions = useOpt(options, valueKey, labelKey)
  const rawInternalLocalOptions = useOpt(localOptions, valueKey, labelKey)

  const isStatusDropdown = useMemo(() => {
    const isStatusName = name && String(name).toLowerCase().includes('status');
    const isStatusLabel = label && typeof label === 'string' && label.toLowerCase().includes('status');
    const isStatusPlaceholder = placeholder && typeof placeholder === 'string' && placeholder.toLowerCase().includes('status');
    return Boolean(isStatusName || isStatusLabel || isStatusPlaceholder);
  }, [name, label, placeholder]);

  const mappedOptions = useMemo(() => {
    if (!isStatusDropdown) return rawMappedOptions;
    return rawMappedOptions.map((opt) => ({
      ...opt,
      variant: opt.variant || (opt.value ? getStatusVariant(opt.value) : undefined)
    }));
  }, [rawMappedOptions, isStatusDropdown]);

  const internalLocalOptions = useMemo(() => {
    if (!isStatusDropdown) return rawInternalLocalOptions;
    return rawInternalLocalOptions.map((opt) => ({
      ...opt,
      variant: opt.variant || (opt.value ? getStatusVariant(opt.value) : undefined)
    }));
  }, [rawInternalLocalOptions, isStatusDropdown]);

  const mappedInitialOption = useMemo(() => {
    let opt = null;
    if (initialOption) {
      if (initialOption && typeof initialOption === 'object' && 'value' in initialOption && 'label' in initialOption) {
        opt = {
          ...initialOption,
          value: String(initialOption.value ?? ''),
          label: String(initialOption.label ?? ''),
        }
      } else {
        const getVal = typeof valueKey === 'function' ? valueKey : (item) => item?.[valueKey || 'value']
        const getLabel = typeof labelKey === 'function' ? labelKey : (item) => item?.[labelKey || 'label']
        opt = {
          ...initialOption,
          value: String(getVal(initialOption) ?? ''),
          label: String(getLabel(initialOption) ?? ''),
        }
      }
    } else if (value && initialLabel) {
      opt = {
        value: String(value),
        label: String(initialLabel),
      }
    }

    if (opt && isStatusDropdown && opt.value) {
      opt.variant = opt.variant || getStatusVariant(opt.value);
    }
    return opt;
  }, [initialOption, value, initialLabel, valueKey, labelKey, isStatusDropdown])

  const initialSelectedValue = useMemo(() => {
    if (isMulti) {
      if (!Array.isArray(value)) return []
      return mappedOptions.filter((opt) => value?.includes(opt.value))
    }
    if (value !== undefined && value !== null && value !== '') {
      return mappedOptions.find((opt) => opt.value?.toString() === value?.toString()) || mappedInitialOption || null
    }
    return null
  }, [value, isMulti, mappedOptions, mappedInitialOption])

  const [selected, setSelected] = useState(initialSelectedValue)

  const loadData = useCallback(async (search, page, append = false) => {
    if (!fetchOptions) return
    if (append) {
      setLocalLoadingMore(true)
    } else {
      setLocalLoading(true)
    }
    try {
      const res = await fetchOptions(search, page, append ? localNextUrl : null)
      const newResults = res?.results || (Array.isArray(res?.options) ? res.options : (Array.isArray(res) ? res : []))
      const hasNext = newResults.length > 0 && Boolean(res?.next || res?.hasMore)
      const incomingCount =
        typeof res?.count === 'number'
          ? res.count
          : typeof res?.totalCount === 'number'
          ? res.totalCount
          : null
      if (incomingCount !== null) {
        setLocalTotalCount(incomingCount)
      }

      setLocalOptions(prev => {
        if (append) {
          const getOptId = (o) => String(o?.value ?? (typeof valueKey === 'function' ? valueKey(o) : (valueKey ? o?.[valueKey] : '')) ?? o?.id ?? '')
          const existingIds = new Set(prev.map(getOptId))
          const filteredNew = newResults.filter(o => !existingIds.has(getOptId(o)))
          return [...prev, ...filteredNew]
        }
        return newResults
      })
      setLocalPage(page)
      setLocalHasMore(hasNext)
      setLocalNextUrl(res?.next || null)
    } catch (err) {
      console.error(err)
    } finally {
      setLocalLoading(false)
      setLocalLoadingMore(false)
    }
  }, [fetchOptions, valueKey, localNextUrl])

  const hasLoadedRef = useRef(false)
  const lastSourceSigRef = useRef('')

  const mappedOptionsSig = useMemo(
    () =>
      mappedOptions
        .map((opt) => `${String(opt?.value ?? '')}\u0000${String(opt?.label ?? '')}`)
        .join('\u0001'),
    [mappedOptions]
  )

  // Sync prop totalCount into local state
  useEffect(() => {
    if (typeof totalCount === 'number') {
      setLocalTotalCount(totalCount)
    }
  }, [totalCount])

  // Trigger initial load or update state when dropdown is opened
  useEffect(() => {
    if (isOpen && fetchOptions) {
      if (!hasLoadedRef.current) {
        if (loading) return
        hasLoadedRef.current = true
        lastSourceSigRef.current = mappedOptionsSig
        if (typeof totalCount === 'number') {
          setLocalTotalCount(totalCount)
        }
        if (mappedOptions.length > 0) {
          setLocalOptions(mappedOptions)
          setLocalHasMore(Boolean(hasMore))
          setLocalNextUrl(nextUrl || null)
          setLocalPage(1)
        } else if (!skipInitialFetch) {
          loadData('', 1)
        }
      } else if (!searchTerm && mappedOptions.length > 0 && localPage === 1) {
        const sourceChanged = mappedOptionsSig !== lastSourceSigRef.current
        if (localOptions.length === 0 || sourceChanged) {
          lastSourceSigRef.current = mappedOptionsSig
          setLocalOptions(mappedOptions)
          setLocalNextUrl(nextUrl || null)
        } else if (nextUrl) {
          setLocalNextUrl(nextUrl)
        }
        setLocalHasMore(Boolean(hasMore))
      }
    }
  }, [isOpen, fetchOptions, skipInitialFetch, loading, loadData, mappedOptions, mappedOptionsSig, localOptions.length, hasMore, nextUrl, searchTerm, localPage, totalCount])

  // Reset local state when dropdown is closed
  useEffect(() => {
    if (!isOpen && fetchOptions) {
      setLocalOptions([])
      setLocalPage(1)
      setLocalHasMore(false)
      setLocalNextUrl(null)
      setSearchTerm('')
      hasLoadedRef.current = false
      lastSourceSigRef.current = ''
      if (typeof totalCount === 'number') {
        setLocalTotalCount(totalCount)
      } else {
        setLocalTotalCount(null)
      }
    }
  }, [isOpen, fetchOptions, totalCount])

  // Handle local searching
  const handleLocalSearch = useCallback((term) => {
    if (!fetchOptions) return
    if (searchTimer.current) clearTimeout(searchTimer.current)
    if (!term) {
      setLocalLoading(true)
      searchTimer.current = setTimeout(() => {
        loadData('', 1, false)
      }, 100)
      return
    }
    // Show the loading state the moment a term is typed so the previous page's rows
    // don't linger through the debounce window — otherwise a no-match search appears to
    // "still show items" until the request resolves. loadData holds it true until then.
    setLocalLoading(true)
    searchTimer.current = setTimeout(() => {
      loadData(term, 1, false)
    }, 300)
  }, [fetchOptions, loadData])

  const handleLocalLoadMore = useCallback(() => {
    if (localLoadingMore || !localHasMore) return
    loadData(searchTerm, localPage + 1, true)
  }, [localLoadingMore, localHasMore, localPage, searchTerm, loadData])

  const isDarkTheme = theme === 'dark'

  const emitChange = useCallback(
    (nextValue, selectedPayload) => {
      if (typeof onValueChange === 'function') {
        onValueChange(nextValue, selectedPayload)
      }
      if (typeof onChange !== 'function') return
      if (emitRawValue) {
        onChange(nextValue, selectedPayload)
        return
      }
      onChange({
        target: {
          name,
          value: nextValue
        },
        value: nextValue,
      }, selectedPayload)
    },
    [onChange, onValueChange, emitRawValue, name],
  )

  // ── Position ───────────────────────────────────────────────────────────

  const updateMenuPosition = useCallback(() => {
    if (!controlRef.current) return
    const rect = controlRef.current.getBoundingClientRect()

    if (!renderInPortal) {
      setOpenUpward(false)
      setMenuStyle({
        position: 'absolute',
        top: '100%',
        left: 0,
        minWidth: '100%',
        width: 'max-content',
        maxWidth: 'min(450px, 95vw)',
        zIndex: 'auto',
        maxHeight: '350px',
        overflowY: 'auto',
      })
      return
    }

    const viewportPadding = 8
    const preferredMenuHeight = 350
    const spaceBelow = window.innerHeight - rect.bottom - viewportPadding
    const spaceAbove = rect.top - viewportPadding
    const openUpward = spaceBelow < preferredMenuHeight && spaceAbove > spaceBelow
    setOpenUpward(openUpward)

    const maxAvailableHeight = Math.max(120, openUpward ? spaceAbove : spaceBelow)
    const computedMaxHeight = Math.min(preferredMenuHeight, maxAvailableHeight)

    // Use clientWidth (excludes scrollbar) for accurate viewport calculations
    const clientWidth = document.documentElement.clientWidth
    const isMobile = clientWidth < 768

    // 1. Determine target menu width
    let targetWidth
    if (menuWidth === 'trigger') {
      targetWidth = rect.width
    } else if (typeof menuWidth === 'number' && menuWidth > 0) {
      targetWidth = menuWidth
    } else if (typeof menuWidth === 'string' && /^\d+px$/.test(menuWidth)) {
      targetWidth = parseInt(menuWidth, 10)
    } else if (minMenuWidth !== null && minMenuWidth !== undefined) {
      targetWidth = Math.max(rect.width, minMenuWidth)
    } else if (!searchable) {
      // When dropdown is non-searchable (simple picker like page size, numbers, quick pickers),
      // match the trigger width unless trigger is unusually narrow (< 70px)
      targetWidth = Math.max(rect.width, 70)
    } else if (isMobile) {
      // On mobile screens, match trigger width if reasonably wide (>= 200px)
      // for a clean, flush appearance inside modals and cards without hanging outside.
      targetWidth = rect.width >= 200
        ? rect.width
        : Math.max(rect.width, Math.min(280, clientWidth - 2 * viewportPadding))
    } else {
      // On desktop searchable dropdowns, maintain a comfortable reading/searching width
      targetWidth = Math.max(rect.width, 280)
    }

    // Clamp targetWidth to available screen width
    targetWidth = Math.min(targetWidth, clientWidth - 2 * viewportPadding)

    // 2. Determine left position
    let left = rect.left

    // If aligning to rect.left would overflow the right viewport edge:
    if (left + targetWidth > clientWidth - viewportPadding) {
      // Align to the right edge of the trigger, but stay inside viewport padding
      const rightAlignedLeft = rect.right - targetWidth
      left = Math.min(rightAlignedLeft, clientWidth - viewportPadding - targetWidth)
    }

    // CRITICAL: Ensure left edge never goes below viewportPadding (never hangs off left edge of screen/modal)
    left = Math.max(viewportPadding, left)

    // If left + targetWidth still overflows right edge, fit exactly into available space
    if (left + targetWidth > clientWidth - viewportPadding) {
      targetWidth = Math.max(rect.width, clientWidth - viewportPadding - left)
    }

    setMenuStyle({
      position: 'fixed',
      top: openUpward ? 'auto' : `${rect.bottom + 4}px`,
      bottom: openUpward ? `${window.innerHeight - rect.top + 4}px` : 'auto',
      left: `${Math.floor(left)}px`,
      width: `${Math.floor(targetWidth)}px`,
      minWidth: `${Math.floor(targetWidth)}px`,
      maxWidth: `${Math.floor(clientWidth - 2 * viewportPadding)}px`,
      zIndex: 9999,
      maxHeight: `${Math.floor(computedMaxHeight)}px`,
      overflowY: 'auto',
    })
  }, [renderInPortal, menuWidth, minMenuWidth, searchable])

  // ── Theme detection ────────────────────────────────────────────────────

  useEffect(() => {
    const applyTheme = () => {
      if (typeof document === 'undefined') return
      const htmlTheme = document.documentElement.getAttribute('data-bs-theme')
      const bodyTheme = document.body?.getAttribute('data-bs-theme')
      setTheme(htmlTheme || bodyTheme || 'light')
    }
    applyTheme()

    const observer = new MutationObserver(applyTheme)
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-bs-theme'],
    })

    return () => observer.disconnect()
  }, [])

  // ── Click-outside + scroll/resize ──────────────────────────────────────

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target) && menuRef.current && !menuRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    if (isOpen) {
      window.addEventListener('scroll', updateMenuPosition, true)
      window.addEventListener('resize', updateMenuPosition)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      window.removeEventListener('scroll', updateMenuPosition, true)
      window.removeEventListener('resize', updateMenuPosition)
    }
  }, [isOpen, updateMenuPosition])

  // Keep portal content inside Bootstrap modal when dropdown is used there,
  // otherwise search input focus can be trapped by the modal.
  useEffect(() => {
    if (!renderInPortal || typeof document === 'undefined') {
      setResolvedPortalTarget(null)
      return
    }

    if (portalTarget) {
      setResolvedPortalTarget(portalTarget)
      return
    }

    const modalParent = dropdownRef.current?.closest('.modal')
    setResolvedPortalTarget(modalParent || document.body)
  }, [renderInPortal, portalTarget, isOpen])

  // ── Sync external value ────────────────────────────────────────────────

  useEffect(() => {
    if (isMulti) {
      const selectedVals = (selected || []).map(s => s.value?.toString()).sort().join(',')
      const propVals = (value || []).map(v => v?.toString()).sort().join(',')
      if (selectedVals === propVals) {
        isSelectingRef.current = false
        return
      }
    } else {
      if (selected && selected.value?.toString() === value?.toString()) {
        isSelectingRef.current = false
        return
      }
      if (isSelectingRef.current && lastSelectedRef.current && lastSelectedRef.current.value?.toString() !== value?.toString()) {
        return
      }
    }

    const list = fetchOptions
      ? [...internalLocalOptions, ...mappedOptions].filter(
        (opt, idx, self) => self.findIndex((o) => o.value === opt.value) === idx
      )
      : mappedOptions
    if (isMulti) {
      setSelected(list.filter((opt) => value?.includes(opt.value)))
    } else {
      const hasSingleValue = value !== undefined && value !== null && value !== ''
      if (!hasSingleValue) {
        setSelected(null)
      } else {
        let found = list.find((opt) => opt.value?.toString() === value?.toString())
        if (!found && mappedInitialOption && mappedInitialOption.value?.toString() === value?.toString()) {
          found = mappedInitialOption
        }
        if (!found && lastSelectedRef.current && lastSelectedRef.current.value?.toString() === value?.toString()) {
          found = lastSelectedRef.current
        }
        setSelected(found || null)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, mappedOptions, internalLocalOptions, isMulti, fetchOptions, mappedInitialOption])

  const filteredOptions = useMemo(() => {
    const list = (fetchOptions && (searchTerm || localOptions.length > 0)) ? internalLocalOptions : mappedOptions
    let finalOptions = [...list]
    if (isMulti && fetchOptions && mappedOptions.length > 0) {
      mappedOptions.forEach((opt) => {
        if (value?.includes(opt.value) && !finalOptions.some(o => String(o.value) === String(opt.value))) {
          finalOptions.unshift(opt)
        }
      })
    }
    // Surface the pre-selected option only when not actively searching and it still
    // matches the current value (preventing stale initialOption leakage after reset).
    const hasSingleValue = value !== undefined && value !== null && value !== '';
    const matchingInitialOpt =
      !isMulti &&
      hasSingleValue &&
      mappedInitialOption &&
      String(mappedInitialOption.value) === String(value)
        ? mappedInitialOption
        : null;
    const activeSelectedOpt = !isMulti ? (matchingInitialOpt || selected) : null;
    if (!searchTerm && activeSelectedOpt && !finalOptions.some(opt => String(opt.value) === String(activeSelectedOpt.value))) {
      finalOptions.unshift(activeSelectedOpt)
    }

    let filtered = finalOptions.filter((opt) => {
      if (serverSearch || fetchOptions) return true
      const labelText = opt.label?.toString().toLowerCase() || ''
      const valText = opt.value?.toString().toLowerCase() || ''
      if (!searchTerm) return true
      return searchByBothKeys
        ? labelText.includes(searchTerm.toLowerCase()) || valText.includes(searchTerm.toLowerCase())
        : labelText.includes(searchTerm.toLowerCase())
    })
    if (showAssigned === 'assigned') filtered = filtered.filter((opt) => opt[assignedFilterKey])
    if (showAssigned === 'unassigned') filtered = filtered.filter((opt) => !opt[assignedFilterKey])

    if (hidePlaceholderOption) {
      filtered = filtered.filter((opt) => opt.value !== '' && opt.value !== null && opt.value !== undefined)
    }

    if (hideSelectedOption && !isMulti && selected) {
      filtered = filtered.filter((opt) => opt.value?.toString() !== selected.value?.toString())
    }

    return filtered
  }, [
    mappedOptions,
    internalLocalOptions,
    searchTerm,
    showAssigned,
    searchByBothKeys,
    assignedFilterKey,
    isMulti,
    selected,
    hideSelectedOption,
    hidePlaceholderOption,
    serverSearch,
    fetchOptions,
    mappedInitialOption,
    value,
  ])

  const remainingCount = useMemo(() => {
    const activeTotal =
      typeof localTotalCount === 'number'
        ? localTotalCount
        : typeof totalCount === 'number'
        ? totalCount
        : null

    if (activeTotal !== null && activeTotal > filteredOptions.length) {
      return activeTotal - filteredOptions.length
    }
    return null
  }, [localTotalCount, totalCount, filteredOptions.length])

  // ── Handlers ───────────────────────────────────────────────────────────

  const handleSelect = (item) => {
    if (isMulti) {
      const alreadySelected = selected.some((sel) => sel.value === item.value)
      const newSelected = alreadySelected ? selected.filter((sel) => sel.value !== item.value) : [...selected, item]
      setSelected(newSelected)
      emitChange(
        newSelected.map((sel) => sel.value),
        newSelected,
      )
    } else {
      isSelectingRef.current = true
      lastSelectedRef.current = item
      setSelected(item)
      emitChange(item.value, item)
      setIsOpen(false)
    }
  }

  const removeSelection = (item) => {
    if (isMulti) {
      const updated = selected.filter((sel) => sel.value !== item.value)
      setSelected(updated)
      emitChange(
        updated.map((sel) => sel.value),
        updated,
      )
    } else {
      isSelectingRef.current = false
      lastSelectedRef.current = null
      setSelected(null)
      emitChange('', null)
    }
  }

  const getDisplayText = (item, truncate = false) => {
    if (!item) return ''
    const baseText = showLabelAndValue ? `${item.label} (${item.value})` : item.label?.toString() || ''
    if (truncate && truncateLength && typeof truncateLength === 'number' && baseText.length > truncateLength) {
      return baseText.substring(0, truncateLength) + '...'
    }
    return baseText
  }

  const isOptionSelected = (opt) => {
    if (isMulti) {
      return Boolean(selected?.some((sel) => sel.value === opt.value))
    }
    return Boolean(selected && selected.value?.toString() === opt.value?.toString())
  }

  const isOptionsLoading = Boolean(fetchOptions ? localLoading : loading)
  const areOptionsVisible = isOpen && !isOptionsLoading && filteredOptions.length > 0
  const hasLoadMoreAction = areOptionsVisible && Boolean(fetchOptions ? localHasMore : hasMore)
  const activeOptionId =
    areOptionsVisible && activeIndex >= 0 && filteredOptions[activeIndex]
      ? `${listboxId}-opt-${activeIndex}`
      : undefined
  const resolvedAriaLabelledBy =
    ariaLabelledByProp ||
    ariaLabelledBy ||
    (!ariaLabelProp && !ariaLabel && typeof label === 'string' && label ? labelId : undefined)
  const resolvedAriaLabel = ariaLabelProp || ariaLabel || undefined
  const resolvedSearchAriaLabel =
    resolvedAriaLabel || (!resolvedAriaLabelledBy ? formattedPlaceholder || 'Search options' : undefined)

  useEffect(() => {
    if (!areOptionsVisible) {
      setActiveIndex(-1)
      return
    }
    setActiveIndex((prev) => {
      if (prev >= 0 && prev < filteredOptions.length) return prev
      const selIdx = filteredOptions.findIndex((opt) =>
        isMulti
          ? selected?.some((sel) => sel.value === opt.value)
          : selected && selected.value?.toString() === opt.value?.toString()
      )
      return selIdx >= 0 ? selIdx : 0
    })
  }, [areOptionsVisible, filteredOptions, isMulti, selected])

  useEffect(() => {
    if (!areOptionsVisible || activeIndex < 0) return
    const activeEl = optionRefs.current[activeIndex]
    if (activeEl && typeof activeEl.scrollIntoView === 'function') {
      activeEl.scrollIntoView({ block: 'nearest' })
    }
  }, [areOptionsVisible, activeIndex])

  useEffect(() => {
    if (!isOpen) return
    const handleDocumentFocusIn = (e) => {
      const target = e?.target
      if (!target) return
      const insideTrigger = dropdownRef.current?.contains(target)
      const insideMenu = menuRef.current?.contains(target)
      if (!insideTrigger && !insideMenu) {
        setIsOpen(false)
        setActiveIndex(-1)
      }
    }
    document.addEventListener('focusin', handleDocumentFocusIn)
    return () => document.removeEventListener('focusin', handleDocumentFocusIn)
  }, [isOpen])

  const closeMenuAndFocusTrigger = useCallback(() => {
    setIsOpen(false)
    setActiveIndex(-1)
    controlRef.current?.focus()
  }, [])

  const openMenuWithIndex = useCallback(
    (preferredIndex = null) => {
      updateMenuPosition()
      setIsOpen(true)
      if (isOptionsLoading || filteredOptions.length === 0) {
        setActiveIndex(-1)
        return
      }
      if (typeof preferredIndex === 'number') {
        setActiveIndex(Math.max(0, Math.min(filteredOptions.length - 1, preferredIndex)))
        return
      }
      const selIdx = filteredOptions.findIndex((opt) =>
        isMulti
          ? selected?.some((sel) => sel.value === opt.value)
          : selected && selected.value?.toString() === opt.value?.toString()
      )
      setActiveIndex(selIdx >= 0 ? selIdx : 0)
    },
    [updateMenuPosition, isOptionsLoading, filteredOptions, isMulti, selected]
  )

  const handleComboboxKeyDown = (e, { fromSearchInput = false } = {}) => {
    if (disabled) return

    if (fromSearchInput) {
      e.stopPropagation()
    }

    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        openMenuWithIndex()
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        openMenuWithIndex(filteredOptions.length - 1)
      }
      return
    }

    if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      closeMenuAndFocusTrigger()
      return
    }

    if (e.key === 'Tab') {
      if (!fromSearchInput && !e.shiftKey && hasLoadMoreAction && loadMoreBtnRef.current) {
        e.preventDefault()
        loadMoreBtnRef.current.focus()
        return
      }
      if (!hasLoadMoreAction || e.shiftKey) {
        setIsOpen(false)
        setActiveIndex(-1)
      }
      return
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (!areOptionsVisible) return
      setActiveIndex((prev) => (prev < 0 || prev >= filteredOptions.length - 1 ? 0 : prev + 1))
      return
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (!areOptionsVisible) return
      setActiveIndex((prev) => (prev <= 0 ? filteredOptions.length - 1 : prev - 1))
      return
    }

    if (!fromSearchInput && e.key === 'Home') {
      e.preventDefault()
      if (areOptionsVisible) setActiveIndex(0)
      return
    }

    if (!fromSearchInput && e.key === 'End') {
      e.preventDefault()
      if (areOptionsVisible) setActiveIndex(filteredOptions.length - 1)
      return
    }

    if (e.key === 'Enter' || (!fromSearchInput && e.key === ' ')) {
      e.preventDefault()
      if (!areOptionsVisible) return
      const targetIdx = activeIndex >= 0 ? activeIndex : 0
      const targetOption = filteredOptions[targetIdx]
      if (targetOption) {
        handleSelect(targetOption)
        if (!isMulti) {
          controlRef.current?.focus()
        }
      }
    }
  }

  // ── Menu Content Component ────────────────────────────────────────────

  const searchSection = (
    <div
      style={{
        padding: '8px',
        borderTop: openUpward ? (isDarkTheme ? '1px solid #2e343b' : '1px solid var(--bs-border-color, rgba(0,0,0,.1))') : 'none',
        borderBottom: openUpward ? 'none' : isDarkTheme ? '1px solid #2e343b' : '1px solid var(--bs-border-color, rgba(0,0,0,.1))',
        backgroundColor: isDarkTheme ? '#1e2227' : 'var(--bs-card-bg, #fff)',
      }}>
      <div className="position-relative d-flex align-items-center">
        <IconifyIcon
          icon="solar:magnifer-linear"
          className="position-absolute text-muted"
          style={{
            left: '10px',
            fontSize: '15px',
            pointerEvents: 'none'
          }}
        />
        <input
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={isOpen}
          aria-controls={listboxId}
          aria-activedescendant={activeOptionId}
          aria-labelledby={resolvedAriaLabelledBy}
          aria-label={resolvedSearchAriaLabel}
          className="form-control form-control-sm"
          placeholder="Search..."
          value={searchTerm}
          onChange={(e) => {
            const val = e.target.value
            setSearchTerm(val)
            if (fetchOptions) {
              handleLocalSearch(val)
            } else if (typeof onSearchChange === 'function') {
              onSearchChange(val)
            }
          }}
          onKeyDown={(e) => handleComboboxKeyDown(e, { fromSearchInput: true })}
          autoFocus
          style={{
            paddingLeft: '32px',
            paddingRight: searchTerm ? '30px' : '12px',
            height: '32px',
            fontSize: '0.8125rem',
            backgroundColor: isDarkTheme ? '#15191c' : '#f8f9fa',
            color: isDarkTheme ? '#dee2e6' : '#212529',
            border: '1px solid',
            borderColor: isDarkTheme ? '#2e343b' : '#e2e8f0',
            borderRadius: '6px',
            boxShadow: 'none',
            transition: 'all 0.15s ease-in-out',
          }}
          onFocus={(e) => {
            e.target.style.borderColor = isDarkTheme ? '#4b5563' : '#cbd5e1'
            e.target.style.backgroundColor = isDarkTheme ? '#15191c' : '#fff'
            e.target.style.boxShadow = isDarkTheme ? '0 0 0 1px #4b5563' : '0 0 0 1px #cbd5e1'
          }}
          onBlur={(e) => {
            e.target.style.borderColor = isDarkTheme ? '#2e343b' : '#e2e8f0'
            e.target.style.backgroundColor = isDarkTheme ? '#15191c' : '#f8f9fa'
            e.target.style.boxShadow = 'none'
          }}
        />
        {searchTerm && (
          <IconifyIcon
            icon="solar:close-circle-bold-duotone"
            className="position-absolute text-muted cursor-pointer"
            style={{
              right: '10px',
              fontSize: '15px'
            }}
            onClick={() => {
              setSearchTerm('')
              if (fetchOptions) {
                handleLocalSearch('')
              } else if (typeof onSearchChange === 'function') {
                onSearchChange('')
              }
            }}
          />
        )}
      </div>
      {showAssignedToggle && (
        <div className="d-flex justify-content-between mt-2">
          {['all', 'assigned', 'unassigned'].map((filter) => (
            <button
              key={filter}
              type="button"
              className={`btn btn-sm ${showAssigned === filter ? 'btn-primary' : 'btn-outline-primary'}`}
              onClick={() => setShowAssigned(filter)}>
              {filter.charAt(0).toUpperCase() + filter.slice(1)}
            </button>
          ))}
        </div>
      )}
    </div>
  )

  optionRefs.current.length = filteredOptions.length

  const optionsSection = (
    <div
      style={{
        flex: 1,
        overflowY: 'auto',
        minHeight: 0,
        padding: '4px'
      }}>
      {isOptionsLoading ? (
        <div
          id={listboxId}
          role="listbox"
          aria-multiselectable={isMulti || undefined}
          style={{
            padding: '12px',
            textAlign: 'center',
            color: isDarkTheme ? '#9ca3af' : '#6c757d',
          }}>
          <div className="spinner-border spinner-border-sm text-primary me-2" role="status"></div>
          Loading...
        </div>
      ) : filteredOptions.length === 0 ? (
        <div
          id={listboxId}
          role="listbox"
          aria-multiselectable={isMulti || undefined}
          style={{
            padding: '12px',
            textAlign: 'center',
            color: isDarkTheme ? '#9ca3af' : '#6c757d',
          }}>
          {searchTerm ? 'No options found' : emptyPlaceholder || 'No options found'}
        </div>
      ) : (
        <>
          <div
            id={listboxId}
            role="listbox"
            aria-multiselectable={isMulti || undefined}
          >
            {filteredOptions.map((opt, idx) => {
              const optionSelected = isOptionSelected(opt)
              const optionActive = idx === activeIndex
              return (
                <button
                  key={opt.value}
                  ref={(el) => {
                    optionRefs.current[idx] = el
                  }}
                  id={`${listboxId}-opt-${idx}`}
                  type="button"
                  role="option"
                  aria-selected={optionSelected}
                  tabIndex={-1}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: textAlign === 'center' ? 'center' : 'flex-start',
                    width: '100%',
                    padding: size === 'sm' ? '6px 12px' : compact ? '8px 12px' : '8px 16px',
                    margin: '2px 0',
                    border: 'none',
                    backgroundColor: optionSelected
                      ? (isDarkTheme ? 'rgba(96, 75, 235, 0.25)' : 'rgba(96, 75, 235, 0.12)')
                      : optionActive
                      ? (isDarkTheme ? 'rgba(96, 75, 235, 0.15)' : 'rgba(96, 75, 235, 0.08)')
                      : 'transparent',
                    color: optionSelected || optionActive
                      ? (isDarkTheme ? '#b8aeff' : 'var(--bs-primary, #604beb)')
                      : (isDarkTheme ? '#dee2e6' : 'inherit'),
                    cursor: 'pointer',
                    fontSize: size === 'sm' ? '0.8125rem' : 'inherit',
                    borderRadius: '6px',
                    fontWeight: optionSelected ? '600' : '500',
                  }}
                  onMouseEnter={() => {
                    setActiveIndex(idx)
                  }}
                  onClick={() => handleSelect(opt)}>
                  {showIcon && (
                    <div className="me-2">
                      <div
                        className="avatar-xs rounded-circle d-flex align-items-center justify-content-center bg-primary bg-opacity-10 text-primary"
                        style={{ width: 24, height: 24 }}
                      >
                        <IconifyIcon icon={icon} className="fs-12" />
                      </div>
                    </div>
                  )}
                  <div className={textAlign === 'center' ? '' : 'flex-grow-1 text-start d-flex align-items-center gap-2'} style={{ fontWeight: 'inherit' }}>
                    {opt.variant && (
                      <span
                        className={`bg-${opt.variant} rounded-circle`}
                        style={{
                          width: '8px',
                          height: '8px',
                          display: 'inline-block',
                          flexShrink: 0,
                        }}
                      />
                    )}
                    <span>{getDisplayText(opt, false)}</span>
                  </div>
                  {optionSelected && textAlign !== 'center' && (
                    <IconifyIcon
                      icon="solar:check-bold"
                      className={`ms-2 fs-14 ${isDarkTheme ? '' : 'text-primary'}`}
                      style={{ color: isDarkTheme ? '#b8aeff' : 'inherit' }}
                    />
                  )}
                </button>
              )
            })}
          </div>
          {hasLoadMoreAction && (
            <div className="p-2 text-center" key="load-more-container">
              <button
                ref={loadMoreBtnRef}
                type="button"
                className="w-100 py-2 d-flex align-items-center justify-content-center border-0"
                disabled={fetchOptions ? localLoadingMore : loadingMore}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    e.preventDefault()
                    e.stopPropagation()
                    closeMenuAndFocusTrigger()
                  } else if (!searchable && e.key === 'Tab' && e.shiftKey) {
                    e.preventDefault()
                    controlRef.current?.focus()
                  }
                }}
                onClick={(e) => {
                  e.stopPropagation()
                  if (fetchOptions) {
                    handleLocalLoadMore()
                  } else if (typeof onLoadMore === 'function') {
                    onLoadMore()
                  }
                }}
                style={{
                  fontSize: '0.8125rem',
                  color: 'var(--bs-primary, #604beb)',
                  fontWeight: '600',
                  backgroundColor: isDarkTheme ? 'rgba(96, 75, 235, 0.15)' : 'rgba(96, 75, 235, 0.06)',
                  borderRadius: '6px',
                  transition: 'all 0.2s ease-in-out',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = isDarkTheme ? 'rgba(96, 75, 235, 0.25)' : 'rgba(96, 75, 235, 0.12)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = isDarkTheme ? 'rgba(96, 75, 235, 0.15)' : 'rgba(96, 75, 235, 0.06)';
                }}
              >
                {(fetchOptions ? localLoadingMore : loadingMore) ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                    Loading...
                  </>
                ) : remainingCount !== null && remainingCount > 0 ? (
                  `Load More (${remainingCount} remaining)...`
                ) : (
                  'Load More...'
                )}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )

  const menuContent = (
    <div
      ref={menuRef}
      data-guide-popup="true"
      style={{
        ...menuStyle,
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: isDarkTheme ? '#1e2227' : 'var(--bs-card-bg, #fff)',
        border: isDarkTheme ? '1px solid #2e343b' : '1px solid var(--bs-border-color, rgba(0,0,0,.15))',
        borderRadius: '8px',
        boxShadow: isDarkTheme ? '0 8px 24px rgba(0, 0, 0, 0.3)' : '0 8px 24px rgba(0,0,0,.12)',
        overflow: 'hidden',
      }}>
      {openUpward ? (
        <>
          {optionsSection}
          {searchable && searchSection}
        </>
      ) : (
        <>
          {searchable && searchSection}
          {optionsSection}
        </>
      )}
    </div>
  )

  // ── Render ─────────────────────────────────────────────────────────────

  return (
    <div
      className={`position-relative ${style?.width ? '' : 'w-100'} ${className}`.trim()}
      style={{ minWidth: 0, ...(style?.width ? { width: style.width } : {}) }}
      ref={dropdownRef}
      data-name={name}
      name={name}
    >
      {/* Label */}
      {label &&
        (typeof label === 'string' ? (
          <Form.Label id={labelId} className="fs-13 fw-semibold">
            {label} {required && <span className="text-danger">*</span>}
          </Form.Label>
        ) : (
          label
        ))}

      {/* Control */}
      <div
        ref={controlRef}
        role="combobox"
        tabIndex={disabled ? -1 : 0}
        aria-controls={listboxId}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-disabled={disabled || undefined}
        aria-activedescendant={!searchable ? activeOptionId : undefined}
        aria-labelledby={resolvedAriaLabelledBy}
        aria-label={resolvedAriaLabel}
        className={`form-control w-100 d-flex ${isMulti ? 'flex-wrap' : 'flex-nowrap'} align-items-center justify-content-start gap-2 ${isInvalid ? 'is-invalid' : ''} ${disabled ? 'bg-light' : ''}`}
        style={{
          minWidth: 0,
          cursor: disabled ? 'not-allowed' : 'pointer',
          minHeight: size === 'sm' ? '31px' : '38px',
          paddingTop: size === 'sm' ? '4px' : '6px',
          paddingBottom: size === 'sm' ? '4px' : '6px',
          paddingLeft: size === 'sm' ? '8px' : '12px',
          paddingRight: size === 'sm' ? '8px' : '12px',
          fontSize: size === 'sm' ? '0.8125rem' : 'inherit',
          overflow: 'hidden',
          backgroundImage: 'none',
          borderColor: isOpen ? 'var(--bs-primary, #604beb)' : 'var(--bs-border-color)',
          boxShadow: isOpen ? '0 0 0 0.15rem rgba(96, 75, 235, 0.15)' : 'none',
          transition: 'border-color 0.15s ease-in-out, box-shadow 0.15s ease-in-out',
          ...style
        }}
        onKeyDown={(e) => handleComboboxKeyDown(e)}
        onClick={() => {
          if (disabled) return
          if (isOpen) {
            setIsOpen(false)
            setActiveIndex(-1)
          } else {
            openMenuWithIndex()
          }
        }}>
        <div
          className={`d-flex ${isMulti ? 'flex-wrap' : 'flex-nowrap'} align-items-center gap-1 flex-grow-1`}
          style={{
            minWidth: 0,
            overflow: 'hidden'
          }}>
          {isMulti && selected?.length > 0 ? (
            selected.map((item) => (
              <span key={item.value} className="badge bg-primary-subtle text-primary d-flex align-items-center gap-1">
                {showIcon && <IconifyIcon icon={icon} className="fs-12" />}
                {getDisplayText(item, true)}
                {!disabled && (
                  <IconifyIcon
                    icon="solar:close-circle-bold-duotone"
                    className="cursor-pointer"
                    onClick={(e) => {
                      e.stopPropagation()
                      removeSelection(item)
                    }}
                  />
                )}
              </span>
            ))
          ) : !isMulti && selected ? (
            <span
              className={`text-truncate text-${textAlign} d-block w-100`}
              title={getDisplayText(selected, false)}
              style={{
                minWidth: 0,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                color: 'inherit'
              }}>
              {showIcon && <IconifyIcon icon={icon} className="fs-14 d-inline-block me-1" style={{ verticalAlign: 'middle' }} />}
              {selected.variant && (
                <span
                  className={`bg-${selected.variant} rounded-circle`}
                  style={{
                    width: '8px',
                    height: '8px',
                    display: 'inline-block',
                    verticalAlign: 'middle',
                    flexShrink: 0,
                    marginRight: '6px',
                  }}
                />
              )}
              <span style={{
                display: 'inline-block',
                maxWidth: '100%',
                verticalAlign: 'middle',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}>
                {getDisplayText(selected, true)}
              </span>
            </span>
          ) : (
            <span
              className={`text-muted text-truncate text-${textAlign} d-block w-100`}
              style={{
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}>
              {formattedPlaceholder}
              {required && ' *'}
            </span>
          )}
        </div>
        <div className="d-flex align-items-center ms-auto">
          {!isMulti && selected && !disabled && isClearable && (
            <IconifyIcon
              icon="solar:close-circle-bold-duotone"
              className="cursor-pointer text-danger fs-18"
              onClick={(e) => {
                e.stopPropagation()
                removeSelection(selected)
              }}
            />
          )}
          <IconifyIcon
            icon="solar:alt-arrow-down-broken"
            className={`text-muted ${size === 'sm' ? 'fs-12' : 'fs-16'}`}
            style={{
              transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
              transition: 'transform 0.2s ease-in-out'
            }}
          />
        </div>
      </div>

      {/* Portal Menu */}
      {isOpen &&
        !disabled &&
        (renderInPortal ? (
          createPortal(menuContent, resolvedPortalTarget || document.body)
        ) : (
          <div style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            width: '100%',
            zIndex: 'auto'
          }}>{menuContent}</div>
        ))}
    </div>
  )
}

export default UniversalSearchableDropdown
