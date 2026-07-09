import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react'
import { Form } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { createPortal } from 'react-dom'

const UniversalSearchableDropdown = ({
  className = '',
  options = [],
  value = null,
  onChange,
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
  showIcon = true,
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
}) => {
  const dropdownRef = useRef(null)
  const controlRef = useRef(null)
  const menuRef = useRef(null)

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
  const [searchTerm, setSearchTerm] = useState('')
  const [selected, setSelected] = useState(isMulti ? [] : null)
  const [showAssigned, setShowAssigned] = useState('all')
  const [theme, setTheme] = useState('light')
  const [resolvedPortalTarget, setResolvedPortalTarget] = useState(null)

  const isDarkTheme = theme === 'dark'

  const emitChange = useCallback(
    (nextValue, selectedPayload) => {
      if (typeof onChange !== 'function') return
      onChange({ target: { name, value: nextValue } }, selectedPayload)
    },
    [onChange, name],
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
    const minMenuHeight = 180
    const preferredMenuHeight = 350
    const spaceBelow = window.innerHeight - rect.bottom - viewportPadding
    const spaceAbove = rect.top - viewportPadding
    const openUpward = spaceBelow < minMenuHeight && spaceAbove > spaceBelow
    setOpenUpward(openUpward)

    const maxAvailableHeight = Math.max(1, openUpward ? spaceAbove : spaceBelow)
    const computedMaxHeight = Math.min(preferredMenuHeight, maxAvailableHeight)

    // Use clientWidth (excludes scrollbar) so that CSS `right` in fixed positioning
    // aligns correctly — window.innerWidth includes the scrollbar and would offset the menu.
    const clientWidth = document.documentElement.clientWidth
    const maxMenuWidth = Math.min(450, clientWidth * 0.95)
    const wouldOverflowRight = rect.left + maxMenuWidth > clientWidth - viewportPadding
    const horizontalStyle = wouldOverflowRight
      ? { right: clientWidth - rect.right }
      : { left: Math.max(rect.left, viewportPadding) }

    setMenuStyle({
      position: 'fixed',
      top: openUpward ? 'auto' : rect.bottom,
      bottom: openUpward ? window.innerHeight - rect.top : 'auto',
      ...horizontalStyle,
      minWidth: `${rect.width}px`,
      width: 'max-content',
      maxWidth: 'min(450px, 95vw)',
      zIndex: 9999,
      maxHeight: `${Math.floor(computedMaxHeight)}px`,
      overflowY: 'auto',
    })
  }, [renderInPortal])

  // ── Theme detection ────────────────────────────────────────────────────

  useEffect(() => {
    const applyTheme = () => {
      if (typeof document === 'undefined') return
      setTheme(document.documentElement.getAttribute('data-bs-theme') || 'light')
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

    const modalRoot = controlRef.current?.closest('.modal-content') || controlRef.current?.closest('.modal')
    setResolvedPortalTarget(modalRoot || document.body)
  }, [renderInPortal, portalTarget, isOpen])

  // ── Sync external value ────────────────────────────────────────────────

  useEffect(() => {
    if (isMulti) {
      setSelected(options.filter((opt) => value?.includes(opt[valueKey])))
    } else {
      const hasSingleValue = value !== undefined && value !== null && value !== ''
      if (!hasSingleValue) {
        setSelected(null)
      } else {
        setSelected(options.find((opt) => opt[valueKey]?.toString() === value?.toString()) || null)
      }
    }
  }, [value, options, isMulti, valueKey])

  // ── Filtered options ───────────────────────────────────────────────────

  const filteredOptions = useMemo(() => {
    // In server-search mode the `options` are already the backend-filtered
    // (and possibly fuzzy) results, so we must NOT re-apply a local substring
    // filter — that would hide typo-tolerant matches that lack the literal term.
    let filtered = options.filter((opt) => {
      if (serverSearch) return true
      const labelText = opt[labelKey]?.toString().toLowerCase() || ''
      const valText = opt[valueKey]?.toString().toLowerCase() || ''
      if (!searchTerm) return true
      return searchByBothKeys
        ? labelText.includes(searchTerm.toLowerCase()) || valText.includes(searchTerm.toLowerCase())
        : labelText.includes(searchTerm.toLowerCase())
    })
    if (showAssigned === 'assigned') filtered = filtered.filter((opt) => opt[assignedFilterKey])
    if (showAssigned === 'unassigned') filtered = filtered.filter((opt) => !opt[assignedFilterKey])

    if (hidePlaceholderOption) {
      filtered = filtered.filter((opt) => opt[valueKey] !== '' && opt[valueKey] !== null && opt[valueKey] !== undefined)
    }

    if (hideSelectedOption && !isMulti && selected) {
      filtered = filtered.filter((opt) => opt[valueKey]?.toString() !== selected[valueKey]?.toString())
    }

    return filtered
  }, [
    options,
    searchTerm,
    showAssigned,
    searchByBothKeys,
    assignedFilterKey,
    labelKey,
    valueKey,
    isMulti,
    selected,
    hideSelectedOption,
    hidePlaceholderOption,
    serverSearch,
  ])

  // ── Handlers ───────────────────────────────────────────────────────────

  const handleSelect = (item) => {
    if (isMulti) {
      const alreadySelected = selected.some((sel) => sel[valueKey] === item[valueKey])
      const newSelected = alreadySelected ? selected.filter((sel) => sel[valueKey] !== item[valueKey]) : [...selected, item]
      setSelected(newSelected)
      emitChange(
        newSelected.map((sel) => sel[valueKey]),
        newSelected,
      )
    } else {
      setSelected(item)
      emitChange(item[valueKey], item)
      setIsOpen(false)
    }
  }

  const removeSelection = (item) => {
    if (isMulti) {
      const updated = selected.filter((sel) => sel[valueKey] !== item[valueKey])
      setSelected(updated)
      emitChange(
        updated.map((sel) => sel[valueKey]),
        updated,
      )
    } else {
      setSelected(null)
      emitChange('', null)
    }
  }

  const getDisplayText = (item, truncate = false) => {
    if (!item) return ''
    const baseText = showLabelAndValue ? `${item[labelKey]} (${item[valueKey]})` : item[labelKey]?.toString() || ''
    if (truncate && truncateLength && typeof truncateLength === 'number' && baseText.length > truncateLength) {
      return baseText.substring(0, truncateLength) + '...'
    }
    return baseText
  }

  const isOptionSelected = (opt) => isMulti && selected.some((sel) => sel[valueKey] === opt[valueKey])

  // ── Menu Content Component ────────────────────────────────────────────

  const searchSection = (
    <div
      style={{
        padding: '8px',
        borderTop: openUpward ? (isDarkTheme ? '1px solid #374151' : '1px solid rgba(0,0,0,.1)') : 'none',
        borderBottom: openUpward ? 'none' : isDarkTheme ? '1px solid #374151' : '1px solid rgba(0,0,0,.1)',
      }}>
      <input
        type="text"
        className={`form-control form-control-sm ${isDarkTheme ? 'bg-dark text-light border-secondary' : ''}`}
        placeholder="Search..."
        value={searchTerm}
        onChange={(e) => {
          const val = e.target.value
          setSearchTerm(val)
          if (typeof onSearchChange === 'function') {
            onSearchChange(val)
          }
        }}
        onKeyDown={(e) => e.stopPropagation()}
        autoFocus
        style={isDarkTheme ? { backgroundColor: '#1f2937', color: '#e5e7eb', borderColor: '#4b5563' } : {}}
      />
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

  const optionsSection = (
    <div style={{ flex: 1, overflowY: 'auto', minHeight: 0 }}>
      {loading ? (
        <div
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
          style={{
            padding: '12px',
            textAlign: 'center',
            color: isDarkTheme ? '#9ca3af' : '#6c757d',
          }}>
          {searchTerm ? 'No options found' : emptyPlaceholder || 'No options found'}
        </div>
      ) : (
        filteredOptions.map((opt) => (
          <button
            key={opt[valueKey]}
            type="button"
            style={{
              display: 'flex',
              alignItems: 'center',
              width: '100%',
              padding: '8px 16px',
              border: 'none',
              backgroundColor: isOptionSelected(opt) ? '#0d6efd' : isDarkTheme ? 'transparent' : 'transparent',
              color: isOptionSelected(opt) ? '#fff' : isDarkTheme ? '#e5e7eb' : '#212529',
              cursor: 'pointer',
              textAlign: 'left',
            }}
            onMouseEnter={(e) => {
              if (!isOptionSelected(opt)) e.currentTarget.style.backgroundColor = isDarkTheme ? '#1f2937' : '#f8f9fa'
            }}
            onMouseLeave={(e) => {
              if (!isOptionSelected(opt)) e.currentTarget.style.backgroundColor = 'transparent'
            }}
            onClick={() => handleSelect(opt)}>
            {showIcon && (
              <div className="me-2">
                <div
                  className={`avatar-xs rounded-circle d-flex align-items-center justify-content-center ${isDarkTheme ? 'bg-secondary' : 'bg-light'}`}>
                  <IconifyIcon icon={icon} className={`text-muted fs-12 ${isDarkTheme ? 'text-secondary' : ''}`} />
                </div>
              </div>
            )}
            <div style={{ fontWeight: 500 }}>{getDisplayText(opt, false)}</div>
          </button>
        ))
      )}
    </div>
  )

  const menuContent = (
    <div
      ref={menuRef}
      style={{
        ...menuStyle,
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: isDarkTheme ? '#111827' : '#fff',
        border: isDarkTheme ? '1px solid #374151' : '1px solid rgba(0,0,0,.15)',
        borderRadius: '0.375rem',
        boxShadow: '0 0.5rem 1rem rgba(0,0,0,.175)',
        overflow: 'hidden',
      }}>
      {openUpward ? (
        <>
          {optionsSection}
          {searchSection}
        </>
      ) : (
        <>
          {searchSection}
          {optionsSection}
        </>
      )}
    </div>
  )

  // ── Render ─────────────────────────────────────────────────────────────

  return (
    <div className={`position-relative w-100 ${className}`} ref={dropdownRef}>
      {/* Label */}
      {label &&
        (typeof label === 'string' ? (
          <Form.Label>
            {label} {required && <span className="text-danger">*</span>}
          </Form.Label>
        ) : (
          label
        ))}

      {/* Control */}
      <div
        ref={controlRef}
        className={`form-control d-flex ${isMulti ? 'flex-wrap' : 'flex-nowrap'} align-items-center justify-content-start gap-2 ${isInvalid ? 'is-invalid' : ''} ${disabled ? 'bg-light' : ''}`}
        style={{ cursor: disabled ? 'not-allowed' : 'pointer', minHeight: compact ? '38px' : '42px', overflow: 'hidden', ...style }}
        onClick={() => {
          if (disabled) return
          updateMenuPosition()
          setIsOpen((o) => !o)
        }}>
        <div
          className={`d-flex ${isMulti ? 'flex-wrap' : 'flex-nowrap'} align-items-center gap-1 flex-grow-1`}
          style={{ minWidth: 0, overflow: 'hidden' }}>
          {isMulti && selected?.length > 0 ? (
            selected.map((item) => (
              <span key={item[valueKey]} className="badge bg-primary-subtle text-primary d-flex align-items-center gap-1">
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
          ) : selected ? (
            <span
              className="text-dark text-truncate text-start d-block w-100"
              title={getDisplayText(selected, false)}
              style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {showIcon && <IconifyIcon icon={icon} className="fs-14 d-inline-block" style={{ verticalAlign: 'middle' }} />}
              <span style={{ verticalAlign: 'middle', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {getDisplayText(selected, true)}
              </span>
            </span>
          ) : (
            <span
              className="text-muted text-truncate text-start d-block w-100"
              style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {formattedPlaceholder}
              {required && ' *'}
            </span>
          )}
        </div>
        <div className="d-flex align-items-center ms-auto">
          {!isMulti && selected && !disabled && (
            <IconifyIcon
              icon="solar:close-circle-bold-duotone"
              className="cursor-pointer text-danger fs-18"
              onClick={(e) => {
                e.stopPropagation()
                removeSelection(selected)
              }}
            />
          )}
          <IconifyIcon icon={isOpen ? 'solar:alt-arrow-up-broken' : 'solar:alt-arrow-down-broken'} />
        </div>
      </div>

      {/* Portal Menu */}
      {isOpen &&
        !disabled &&
        (renderInPortal ? (
          createPortal(menuContent, resolvedPortalTarget || document.body)
        ) : (
          <div style={{ position: 'absolute', top: '100%', left: 0, width: '100%', zIndex: 'auto' }}>{menuContent}</div>
        ))}
    </div>
  )
}

export default UniversalSearchableDropdown
