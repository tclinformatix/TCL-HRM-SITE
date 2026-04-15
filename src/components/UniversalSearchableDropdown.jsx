import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react'
import { Form } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { createPortal } from 'react-dom'

const UniversalSearchableDropdown = ({
  className = '',
  style = {},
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
  compact = true,
}) => {
  const dropdownRef = useRef(null)
  const controlRef = useRef(null)
  const menuRef = useRef(null)

  const [menuStyle, setMenuStyle] = useState({})
  const [isOpen, setIsOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [selected, setSelected] = useState(isMulti ? [] : null)
  const [showAssigned, setShowAssigned] = useState('all')
  const [theme, setTheme] = useState('light')

  const isDarkTheme = theme === 'dark'

  // ── Position ───────────────────────────────────────────────────────────

  const updateMenuPosition = useCallback(() => {
    if (!controlRef.current) return
    const rect = controlRef.current.getBoundingClientRect()
    setMenuStyle({
      position: renderInPortal ? 'fixed' : 'absolute',
      top: renderInPortal ? rect.bottom : 'calc(100% + 6px)',
      left: renderInPortal ? rect.left : 0,
      width: renderInPortal ? rect.width : '100%',
      zIndex: renderInPortal ? 30000 : 1060,
      maxHeight: '320px',
      overflowY: 'auto',
    })
  }, [renderInPortal])

  useEffect(() => {
    const applyTheme = () => {
      if (typeof document === 'undefined') return
      setTheme(document.documentElement.getAttribute('data-bs-theme') || 'light')
    }

    applyTheme()

    if (typeof window === 'undefined') return undefined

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

  // ── Sync external value ────────────────────────────────────────────────

  useEffect(() => {
    if (isMulti) {
      setSelected(options.filter((opt) => value?.includes(opt[valueKey])))
    } else {
      setSelected(options.find((opt) => opt[valueKey]?.toString() === value?.toString()) || null)
    }
  }, [value, options, isMulti, valueKey])

  // ── Filtered options ───────────────────────────────────────────────────

  const filteredOptions = useMemo(() => {
    let filtered = options.filter((opt) => {
      const labelText = opt[labelKey]?.toString().toLowerCase() || ''
      const valText = opt[valueKey]?.toString().toLowerCase() || ''
      if (!searchTerm) return true
      return searchByBothKeys
        ? labelText.includes(searchTerm.toLowerCase()) || valText.includes(searchTerm.toLowerCase())
        : labelText.includes(searchTerm.toLowerCase())
    })
    if (showAssigned === 'assigned') filtered = filtered.filter((opt) => opt[assignedFilterKey])
    if (showAssigned === 'unassigned') filtered = filtered.filter((opt) => !opt[assignedFilterKey])
    return filtered
  }, [options, searchTerm, showAssigned, searchByBothKeys, assignedFilterKey, labelKey, valueKey])

  // ── Handlers ───────────────────────────────────────────────────────────

  const handleSelect = (item) => {
    if (isMulti) {
      const alreadySelected = selected.some((sel) => sel[valueKey] === item[valueKey])
      const newSelected = alreadySelected ? selected.filter((sel) => sel[valueKey] !== item[valueKey]) : [...selected, item]
      setSelected(newSelected)
      onChange({ target: { name, value: newSelected.map((sel) => sel[valueKey]) } })
    } else {
      setSelected(item)
      onChange({ target: { name, value: item[valueKey] } })
      setIsOpen(false)
    }
  }

  const removeSelection = (item) => {
    if (isMulti) {
      const updated = selected.filter((sel) => sel[valueKey] !== item[valueKey])
      setSelected(updated)
      onChange({ target: { name, value: updated.map((sel) => sel[valueKey]) } })
    } else {
      setSelected(null)
      onChange({ target: { name, value: null } })
    }
  }

  const getDisplayText = (item) => {
    if (!item) return ''
    return showLabelAndValue ? `${item[labelKey]} (${item[valueKey]})` : item[labelKey]
  }

  const isOptionSelected = (opt) => isMulti && selected.some((sel) => sel[valueKey] === opt[valueKey])

  // ── Render ─────────────────────────────────────────────────────────────

  return (
    <div className={`position-relative w-100 ${className}`} ref={dropdownRef} style={style}>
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
        className={`form-control d-flex flex-wrap align-items-center justify-content-between gap-2 ${isInvalid ? 'is-invalid' : ''} ${disabled ? 'bg-light' : ''}`}
        style={{
          cursor: disabled ? 'not-allowed' : 'pointer',
          minHeight: compact ? '38px' : '42px',
          backgroundColor: isDarkTheme ? 'var(--bs-secondary-bg)' : 'var(--bs-body-bg)',
          color: 'var(--bs-body-color)',
          borderColor: 'var(--bs-border-color)',
        }}
        onClick={() => {
          if (disabled) return
          updateMenuPosition()
          setIsOpen((o) => !o)
        }}>
        <div className="d-flex flex-wrap align-items-center gap-1 flex-grow-1">
          {isMulti && selected?.length > 0 ? (
            selected.map((item) => (
              <span
                key={item[valueKey]}
                className={`badge d-flex align-items-center gap-1 ${isDarkTheme ? 'bg-primary-subtle text-primary-emphasis' : 'bg-primary-subtle text-primary'}`}>
                {showIcon && <IconifyIcon icon={icon} className="fs-12" />}
                {getDisplayText(item)}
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
            <span className="text-dark d-flex align-items-center justify-content-between gap-1 w-100">
              {showIcon && <IconifyIcon icon={icon} className={`fs-14 ${isDarkTheme ? 'text-body' : ''}`} />}
              {getDisplayText(selected)}
              {!disabled && (
                <IconifyIcon
                  icon="solar:close-circle-bold-duotone"
                  className="ms-1 cursor-pointer text-danger fs-18"
                  onClick={(e) => {
                    e.stopPropagation()
                    removeSelection(selected)
                  }}
                />
              )}
            </span>
          ) : (
            <span className="text-muted">
              {placeholder}
              {required && ' *'}
            </span>
          )}
        </div>
        <IconifyIcon icon={isOpen ? 'solar:alt-arrow-up-broken' : 'solar:alt-arrow-down-broken'} />
      </div>

      {/* Portal Menu */}
      {isOpen &&
        !disabled &&
        (renderInPortal ? (
          createPortal(
            <DropdownMenuBody
              menuRef={menuRef}
              menuStyle={menuStyle}
              theme={theme}
              isDarkTheme={isDarkTheme}
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
              showAssignedToggle={showAssignedToggle}
              showAssigned={showAssigned}
              setShowAssigned={setShowAssigned}
              filteredOptions={filteredOptions}
              isOptionSelected={isOptionSelected}
              handleSelect={handleSelect}
              getDisplayText={getDisplayText}
              showIcon={showIcon}
              icon={icon}
            />,
            document.body,
          )
        ) : (
          <DropdownMenuBody
            menuRef={menuRef}
            menuStyle={menuStyle}
            theme={theme}
            isDarkTheme={isDarkTheme}
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            showAssignedToggle={showAssignedToggle}
            showAssigned={showAssigned}
            setShowAssigned={setShowAssigned}
            filteredOptions={filteredOptions}
            isOptionSelected={isOptionSelected}
            handleSelect={handleSelect}
            getDisplayText={getDisplayText}
            showIcon={showIcon}
            icon={icon}
          />
        ))}
    </div>
  )
}

const DropdownMenuBody = ({
  menuRef,
  menuStyle,
  isDarkTheme,
  searchTerm,
  setSearchTerm,
  showAssignedToggle,
  showAssigned,
  setShowAssigned,
  filteredOptions,
  isOptionSelected,
  handleSelect,
  getDisplayText,
  showIcon,
  icon,
}) => {
  const menuBodyStyle = {
    ...menuStyle,
    display: 'block',
    backgroundColor: isDarkTheme ? 'var(--bs-secondary-bg)' : 'var(--bs-body-bg)',
    background: isDarkTheme ? 'var(--bs-secondary-bg)' : 'var(--bs-body-bg)',
    color: 'var(--bs-body-color)',
    border: '1px solid var(--bs-border-color)',
    borderRadius: '0.5rem',
    boxShadow: '0 0.75rem 1.5rem rgba(0,0,0,.18)',
    overflowY: 'auto',
    opacity: 1,
    isolation: 'isolate',
    backdropFilter: 'none',
  }

  return (
    <div ref={menuRef} style={menuBodyStyle}>
      <div style={{ padding: '8px', backgroundColor: isDarkTheme ? 'var(--bs-secondary-bg)' : 'var(--bs-body-bg)' }}>
        <input
          type="text"
          className={`form-control form-control-sm ${isDarkTheme ? 'bg-secondary text-body border-secondary' : ''}`}
          placeholder="Search..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          autoFocus
        />
        {showAssignedToggle && (
          <div className="d-flex justify-content-between mt-2 gap-1">
            {['all', 'assigned', 'unassigned'].map((filter) => (
              <button
                key={filter}
                type="button"
                className={`btn btn-sm flex-fill ${showAssigned === filter ? 'btn-primary' : 'btn-outline-primary'}`}
                onClick={() => setShowAssigned(filter)}>
                {filter.charAt(0).toUpperCase() + filter.slice(1)}
              </button>
            ))}
          </div>
        )}
      </div>

      {filteredOptions.length === 0 ? (
        <div
          style={{
            padding: '12px',
            textAlign: 'center',
            color: 'var(--bs-secondary-color)',
            backgroundColor: isDarkTheme ? 'var(--bs-secondary-bg)' : 'var(--bs-body-bg)',
          }}>
          No options found
        </div>
      ) : (
        filteredOptions.map((opt) => {
          const selectedOption = isOptionSelected(opt)
          return (
            <button
              key={opt.value}
              type="button"
              style={{
                display: 'flex',
                alignItems: 'center',
                width: '100%',
                padding: '8px 14px',
                border: 'none',
                backgroundColor: selectedOption ? 'var(--bs-primary)' : 'transparent',
                color: selectedOption ? 'var(--bs-white)' : 'var(--bs-body-color)',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'background-color 0.12s ease, color 0.12s ease',
              }}
              onMouseEnter={(e) => {
                if (!selectedOption) e.currentTarget.style.backgroundColor = 'var(--bs-tertiary-bg)'
              }}
              onMouseLeave={(e) => {
                if (!selectedOption) e.currentTarget.style.backgroundColor = 'transparent'
              }}
              onClick={() => handleSelect(opt)}>
              {showIcon && (
                <div className="me-2">
                  <div
                    className={`avatar-xs rounded-circle d-flex align-items-center justify-content-center ${isDarkTheme ? 'bg-body-tertiary' : 'bg-light'}`}>
                    <IconifyIcon icon={icon} className="text-muted fs-12" />
                  </div>
                </div>
              )}
              <div style={{ fontWeight: 500 }}>{getDisplayText(opt)}</div>
            </button>
          )
        })
      )}
    </div>
  )
}

export default UniversalSearchableDropdown
