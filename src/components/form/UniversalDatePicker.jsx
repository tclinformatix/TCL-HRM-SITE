import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { Form } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
]

const UniversalDatePicker = ({
  className = '',
  value = '',
  onChange,
  name = 'date',
  label = null,
  isInvalid = false,
  required = false,
  disabled = false,
  compact = false,
  size = null, // 'sm' or null
  style = {},
  min = '',
  max = '',
  defaultViewDate = null,
  type = 'date',
  placement = 'auto', // 'auto' | 'top' | 'bottom'
  minYear = 1900,
  maxYear = null,
  ...rest
}) => {
  const containerRef = useRef(null)
  const inputRef = useRef(null)
  const popoverRef = useRef(null)
  const yearMenuRef = useRef(null)

  const [isFocused, setIsFocused] = useState(false)
  const [showCalendar, setShowCalendar] = useState(false)
  const [showMonthDropdown, setShowMonthDropdown] = useState(false)
  const [showYearDropdown, setShowYearDropdown] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 0, upward: false })

  useEffect(() => {
    setMounted(true)
  }, [])

  const updateCoords = () => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect()
      const calendarHeight = 330
      const calendarWidth = popoverRef.current?.offsetWidth || 290
      const spaceBelow = window.innerHeight - rect.bottom
      const spaceAbove = rect.top

      let top = 0
      let upward = false

      if (placement === 'top' || (placement === 'auto' && spaceBelow < calendarHeight && spaceAbove > spaceBelow)) {
        top = rect.top + window.scrollY - calendarHeight - 4
        upward = true
      } else {
        top = rect.bottom + window.scrollY + 4
      }

      // Horizontal smart alignment:
      // Default: align with the left edge of the input (rect.left)
      let left = rect.left + window.scrollX
      const viewportPadding = 12
      const rightOverflow = rect.left + calendarWidth - (window.innerWidth - viewportPadding)

      // If calendar doesn't fit on the right, show it aligned to the right edge of the input (extending to the left)
      if (rightOverflow > 0) {
        left = rect.right + window.scrollX - calendarWidth
      }

      // Safeguard against overflowing the left edge of the screen
      if (left < window.scrollX + viewportPadding) {
        left = window.scrollX + viewportPadding
      }

      setCoords({
        top,
        left,
        width: rect.width,
        upward
      })
    }
  }

  useEffect(() => {
    if (showCalendar) {
      updateCoords()
      const raf = requestAnimationFrame(() => {
        updateCoords()
      })
      window.addEventListener('resize', updateCoords)
      window.addEventListener('scroll', updateCoords, true)
      return () => {
        cancelAnimationFrame(raf)
        window.removeEventListener('resize', updateCoords)
        window.removeEventListener('scroll', updateCoords, true)
      }
    }
  }, [showCalendar, placement])

  const unwrapValue = (v) => {
    if (v && typeof v === 'object' && !(v instanceof Date)) {
      if (v.target && v.target.value !== undefined) return v.target.value
      if (v.value !== undefined) return v.value
      return ''
    }
    return v
  }

  // Parse a date string YYYY-MM-DD or YYYY-MM-DDTHH:MM or Date object safely
  const parseDateString = (val) => {
    const cleanVal = unwrapValue(val)
    if (!cleanVal && cleanVal !== 0) return null
    if (cleanVal instanceof Date) {
      return isNaN(cleanVal.getTime()) ? null : cleanVal
    }
    if (typeof cleanVal === 'number') {
      const date = new Date(cleanVal)
      return isNaN(date.getTime()) ? null : date
    }
    if (type === 'datetime-local') {
      const date = new Date(cleanVal)
      if (isNaN(date.getTime())) return null
      return date
    } else {
      const str = String(cleanVal).trim()
      const dateOnly = str.split('T')[0].split(' ')[0]
      const parts = dateOnly.split('-').map(Number)
      if (parts.length === 3 && !parts.some(isNaN)) {
        if (parts[0] > 1000) {
          const [y, m, d] = parts
          return new Date(y, m - 1, d)
        } else if (parts[2] > 1000) {
          const [d, m, y] = parts
          return new Date(y, m - 1, d)
        }
      }
      const slashParts = dateOnly.split('/').map(Number)
      if (slashParts.length === 3 && !slashParts.some(isNaN)) {
        if (slashParts[2] > 1000) {
          const [d, m, y] = slashParts
          return new Date(y, m - 1, d)
        } else if (slashParts[0] > 1000) {
          const [y, m, d] = slashParts
          return new Date(y, m - 1, d)
        }
      }
      const fallbackDate = new Date(str)
      return isNaN(fallbackDate.getTime()) ? null : fallbackDate
    }
  }

  const normalizedValue = unwrapValue(value)

  const resolveViewDate = useCallback(() => {
    if (normalizedValue) {
      const parsed = parseDateString(normalizedValue)
      if (parsed) return parsed
    }
    if (defaultViewDate) {
      const parsed = parseDateString(defaultViewDate)
      if (parsed) return parsed
    }
    const today = new Date()
    const minDate = min ? (min === 'today' ? new Date() : parseDateString(min)) : null
    const maxDate = max ? (max === 'today' ? new Date() : parseDateString(max)) : null

    if (minDate) minDate.setHours(0, 0, 0, 0)
    if (maxDate) maxDate.setHours(23, 59, 59, 999)

    if (minDate && maxDate) {
      if (today >= minDate && today <= maxDate) return today
      return minDate
    }
    if (minDate && today < minDate) return minDate
    if (maxDate && today > maxDate) return maxDate
    if (minDate) return minDate
    if (maxDate) return maxDate

    return today
  }, [normalizedValue, defaultViewDate, min, max, type])

  const getInitialState = () => {
    const date = resolveViewDate()
    return {
      month: date.getMonth(),
      year: date.getFullYear(),
      hour: date.getHours(),
      minute: date.getMinutes()
    }
  }

  const initialState = getInitialState()
  const [currentMonth, setCurrentMonth] = useState(initialState.month)
  const [currentYear, setCurrentYear] = useState(initialState.year)
  const [currentHour, setCurrentHour] = useState(initialState.hour)
  const [currentMinute, setCurrentMinute] = useState(initialState.minute)

  // Sync state if value or bounds change from parent
  useEffect(() => {
    if (normalizedValue) {
      const parsed = parseDateString(normalizedValue)
      if (parsed) {
        setCurrentMonth(parsed.getMonth())
        setCurrentYear(parsed.getFullYear())
        setCurrentHour(parsed.getHours())
        setCurrentMinute(parsed.getMinutes())
      }
    } else {
      const viewDate = resolveViewDate()
      if (viewDate) {
        setCurrentMonth(viewDate.getMonth())
        setCurrentYear(viewDate.getFullYear())
      }
    }
  }, [normalizedValue, defaultViewDate, min, max, resolveViewDate])

  // Close calendar when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target) &&
        !(popoverRef.current && popoverRef.current.contains(event.target))
      ) {
        setShowCalendar(false)
        setShowMonthDropdown(false)
        setShowYearDropdown(false)
      } else {
        // Close dropdowns if clicking elsewhere inside the calendar
        const activeRef = popoverRef.current || containerRef.current
        const monthBtn = activeRef.querySelector('.month-dropdown-btn')
        const monthMenu = activeRef.querySelector('.month-dropdown-menu')
        if (monthBtn && !monthBtn.contains(event.target) && monthMenu && !monthMenu.contains(event.target)) {
          setShowMonthDropdown(false)
        }
        const yearBtn = activeRef.querySelector('.year-dropdown-btn')
        const yearMenu = activeRef.querySelector('.year-dropdown-menu')
        if (yearBtn && !yearBtn.contains(event.target) && yearMenu && !yearMenu.contains(event.target)) {
          setShowYearDropdown(false)
        }
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Scroll current year option into view
  useEffect(() => {
    if (showYearDropdown && yearMenuRef.current) {
      const activeBtn = yearMenuRef.current.querySelector(`[data-year="${currentYear}"]`)
      if (activeBtn) {
        activeBtn.scrollIntoView({ block: 'center' })
      }
    }
  }, [showYearDropdown, currentYear])

  const handleContainerClick = (e) => {
    if (e.target.closest('.date-clear-btn')) return
    if (e.target.closest('.custom-calendar-popover')) return
    if (disabled) return
    if (!showCalendar && !normalizedValue) {
      const viewDate = resolveViewDate()
      if (viewDate) {
        setCurrentMonth(viewDate.getMonth())
        setCurrentYear(viewDate.getFullYear())
      }
    }
    setShowCalendar(prev => !prev)
  }

  const handleClear = (e) => {
    if (e) e.stopPropagation()
    setShowCalendar(false)
    if (onChange) {
      onChange({
        target: {
          name,
          value: '',
        },
      })
    }
  }

  const formatLocalDate = (y, m, d) => {
    const pad = (num) => String(num).padStart(2, '0')
    return `${y}-${pad(m + 1)}-${pad(d)}`
  }

  const formatLocalDateTime = (y, m, d, hr, min) => {
    const pad = (num) => String(num).padStart(2, '0')
    return `${y}-${pad(m + 1)}-${pad(d)}T${pad(hr)}:${pad(min)}`
  }

  const handleDayClick = (d, m, y) => {
    if (isDateDisabled(d, m, y)) return
    let newValue
    if (type === 'datetime-local') {
      newValue = formatLocalDateTime(y, m, d, currentHour, currentMinute)
    } else {
      newValue = formatLocalDate(y, m, d)
      setShowCalendar(false)
    }

    if (onChange) {
      onChange({
        target: {
          name,
          value: newValue,
        },
      })
    }
  }

  const handleTodayClick = () => {
    const today = new Date()
    const y = today.getFullYear()
    const m = today.getMonth()
    const d = today.getDate()

    if (isDateDisabled(d, m, y)) return

    let newValue
    if (type === 'datetime-local') {
      newValue = formatLocalDateTime(y, m, d, currentHour, currentMinute)
    } else {
      newValue = formatLocalDate(y, m, d)
      setShowCalendar(false)
    }

    if (onChange) {
      onChange({
        target: {
          name,
          value: newValue,
        },
      })
    }
  }

  const handleHourChange = (e) => {
    const hr = Math.max(0, Math.min(23, parseInt(e.target.value) || 0))
    setCurrentHour(hr)

    const parsed = parseDateString(value)
    if (parsed) {
      const newValue = formatLocalDateTime(parsed.getFullYear(), parsed.getMonth(), parsed.getDate(), hr, currentMinute)
      if (onChange) {
        onChange({ target: { name, value: newValue } })
      }
    }
  }

  const handleMinuteChange = (e) => {
    const minVal = Math.max(0, Math.min(59, parseInt(e.target.value) || 0))
    setCurrentMinute(minVal)

    const parsed = parseDateString(value)
    if (parsed) {
      const newValue = formatLocalDateTime(parsed.getFullYear(), parsed.getMonth(), parsed.getDate(), currentHour, minVal)
      if (onChange) {
        onChange({ target: { name, value: newValue } })
      }
    }
  }

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11)
      setCurrentYear(prev => prev - 1)
    } else {
      setCurrentMonth(prev => prev - 1)
    }
  }

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0)
      setCurrentYear(prev => prev + 1)
    } else {
      setCurrentMonth(prev => prev + 1)
    }
  }

  const isPrevMonthDisabled = useMemo(() => {
    if (!min) return false
    const minDate = min === 'today' ? new Date() : parseDateString(min)
    if (!minDate) return false
    minDate.setHours(0, 0, 0, 0)
    const lastDayOfPrevMonth = new Date(currentYear, currentMonth, 0, 23, 59, 59, 999)
    return lastDayOfPrevMonth < minDate
  }, [min, currentYear, currentMonth])

  const isNextMonthDisabled = useMemo(() => {
    if (!max) return false
    const maxDate = max === 'today' ? new Date() : parseDateString(max)
    if (!maxDate) return false
    maxDate.setHours(23, 59, 59, 999)
    const firstDayOfNextMonth = new Date(currentYear, currentMonth + 1, 1, 0, 0, 0, 0)
    return firstDayOfNextMonth > maxDate
  }, [max, currentYear, currentMonth])

  const isMonthOptionDisabled = (idx) => {
    if (min) {
      const minDate = min === 'today' ? new Date() : parseDateString(min)
      if (minDate) {
        minDate.setHours(0, 0, 0, 0)
        const lastDayOfMonth = new Date(currentYear, idx + 1, 0, 23, 59, 59, 999)
        if (lastDayOfMonth < minDate) return true
      }
    }
    if (max) {
      const maxDate = max === 'today' ? new Date() : parseDateString(max)
      if (maxDate) {
        maxDate.setHours(23, 59, 59, 999)
        const firstDayOfMonth = new Date(currentYear, idx, 1, 0, 0, 0, 0)
        if (firstDayOfMonth > maxDate) return true
      }
    }
    return false
  }

  const isYearOptionDisabled = (y) => {
    if (min) {
      const minDate = min === 'today' ? new Date() : parseDateString(min)
      if (minDate) {
        minDate.setHours(0, 0, 0, 0)
        const lastDayOfYear = new Date(y, 11, 31, 23, 59, 59, 999)
        if (lastDayOfYear < minDate) return true
      }
    }
    if (max) {
      const maxDate = max === 'today' ? new Date() : parseDateString(max)
      if (maxDate) {
        maxDate.setHours(23, 59, 59, 999)
        const firstDayOfYear = new Date(y, 0, 1, 0, 0, 0, 0)
        if (firstDayOfYear > maxDate) return true
      }
    }
    return false
  }

  const getDaysInMonth = (year, month) => {
    return new Date(year, month + 1, 0).getDate()
  }

  const getFirstDayOfMonth = (year, month) => {
    return new Date(year, month, 1).getDay()
  }

  const generateCalendarDays = () => {
    const days = []
    const daysInMonth = getDaysInMonth(currentYear, currentMonth)
    const firstDay = getFirstDayOfMonth(currentYear, currentMonth)

    // Previous month padding days
    const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1
    const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear
    const daysInPrevMonth = getDaysInMonth(prevYear, prevMonth)

    for (let i = firstDay - 1; i >= 0; i--) {
      days.push({
        day: daysInPrevMonth - i,
        month: prevMonth,
        year: prevYear,
        isCurrentMonth: false,
      })
    }

    // Current month days
    for (let i = 1; i <= daysInMonth; i++) {
      days.push({
        day: i,
        month: currentMonth,
        year: currentYear,
        isCurrentMonth: true,
      })
    }

    // Next month padding days
    const totalDays = days.length
    const nextMonth = currentMonth === 11 ? 0 : currentMonth + 1
    const nextYear = currentMonth === 11 ? currentYear + 1 : currentYear
    const remainingDays = 42 - totalDays

    for (let i = 1; i <= remainingDays; i++) {
      days.push({
        day: i,
        month: nextMonth,
        year: nextYear,
        isCurrentMonth: false,
      })
    }

    return days
  }

  const isSelectedDay = (d, m, y) => {
    const parsed = parseDateString(value)
    if (!parsed) return false
    return parsed.getDate() === d && parsed.getMonth() === m && parsed.getFullYear() === y
  }

  const isTodayDay = (d, m, y) => {
    const today = new Date()
    return today.getDate() === d && today.getMonth() === m && today.getFullYear() === y
  }

  const isDateDisabled = (d, m, y) => {
    const cellDate = new Date(y, m, d, 0, 0, 0, 0)
    if (min) {
      const minDate = min === 'today' ? new Date() : parseDateString(min)
      if (minDate) {
        minDate.setHours(0, 0, 0, 0)
        if (cellDate < minDate) return true
      }
    }
    if (max) {
      const maxDate = max === 'today' ? new Date() : parseDateString(max)
      if (maxDate) {
        maxDate.setHours(23, 59, 59, 999)
        if (cellDate > maxDate) return true
      }
    }
    return false
  }

  const isTodayDisabled = useMemo(() => {
    const today = new Date()
    return isDateDisabled(today.getDate(), today.getMonth(), today.getFullYear())
  }, [min, max])

  const formatDateForDisplay = (val) => {
    const cleanVal = unwrapValue(val)
    if (!cleanVal && cleanVal !== 0) return ''
    if (cleanVal instanceof Date) {
      if (isNaN(cleanVal.getTime())) return ''
      const d = String(cleanVal.getDate()).padStart(2, '0')
      const m = String(cleanVal.getMonth() + 1).padStart(2, '0')
      const y = cleanVal.getFullYear()
      if (type === 'datetime-local') {
        let hr = cleanVal.getHours()
        const min = String(cleanVal.getMinutes()).padStart(2, '0')
        const ampm = hr >= 12 ? 'PM' : 'AM'
        hr = hr % 12
        hr = hr ? hr : 12
        const formattedHour = String(hr).padStart(2, '0')
        return `${d}-${m}-${y} ${formattedHour}:${min} ${ampm}`
      }
      return `${d}-${m}-${y}`
    }

    if (typeof cleanVal === 'number') {
      const date = new Date(cleanVal)
      if (isNaN(date.getTime())) return ''
      return formatDateForDisplay(date)
    }

    const str = String(cleanVal).trim()
    if (!str) return ''

    if (type === 'datetime-local') {
      const date = new Date(str)
      if (isNaN(date.getTime())) return str
      const d = String(date.getDate()).padStart(2, '0')
      const m = String(date.getMonth() + 1).padStart(2, '0')
      const y = date.getFullYear()
      let hr = date.getHours()
      const min = String(date.getMinutes()).padStart(2, '0')
      const ampm = hr >= 12 ? 'PM' : 'AM'
      hr = hr % 12
      hr = hr ? hr : 12
      const formattedHour = String(hr).padStart(2, '0')
      return `${d}-${m}-${y} ${formattedHour}:${min} ${ampm}`
    } else {
      const dateOnly = str.split('T')[0].split(' ')[0]
      const parts = dateOnly.split('-')
      if (parts.length === 3 && parts.every(p => p.trim() !== '' && !isNaN(Number(p)))) {
        const [p1, p2, p3] = parts
        if (Number(p1) > 1000) {
          // YYYY-MM-DD -> DD-MM-YYYY
          return `${String(p3).padStart(2, '0')}-${String(p2).padStart(2, '0')}-${p1}`
        } else {
          // DD-MM-YYYY
          return `${String(p1).padStart(2, '0')}-${String(p2).padStart(2, '0')}-${p3}`
        }
      }
      const slashParts = dateOnly.split('/')
      if (slashParts.length === 3 && slashParts.every(p => p.trim() !== '' && !isNaN(Number(p)))) {
        const [p1, p2, p3] = slashParts
        if (Number(p1) > 1000) {
          return `${String(p3).padStart(2, '0')}-${String(p2).padStart(2, '0')}-${p1}`
        } else {
          return `${String(p1).padStart(2, '0')}-${String(p2).padStart(2, '0')}-${p3}`
        }
      }
      const parsed = new Date(str)
      if (!isNaN(parsed.getTime())) {
        const d = String(parsed.getDate()).padStart(2, '0')
        const m = String(parsed.getMonth() + 1).padStart(2, '0')
        const y = parsed.getFullYear()
        return `${d}-${m}-${y}`
      }
      return str
    }
  }

  // Generate list of years (1900 to current year + 20 by default)
  const currentYearNum = new Date().getFullYear()
  const startYear = minYear !== undefined && minYear !== null && !isNaN(Number(minYear)) ? Number(minYear) : 1900
  const endYear = maxYear !== undefined && maxYear !== null && !isNaN(Number(maxYear)) ? Number(maxYear) : currentYearNum + 20
  const YEARS = Array.from({ length: Math.max(1, endYear - startYear + 1) }, (_, i) => startYear + i)

  return (
    <div ref={containerRef} className={`position-relative w-100 ${className}`} style={{ zIndex: showCalendar ? 9999 : 'auto' }}>
      {/* Label */}
      {label &&
        (typeof label === 'string' ? (
          <Form.Label>
            {label} {required && <span className="text-danger">*</span>}
          </Form.Label>
        ) : (
          label
        ))}

      {/* Input control container */}
      <div
        onClick={handleContainerClick}
        className={`form-control d-flex align-items-center justify-content-between gap-2 ${isInvalid ? 'is-invalid' : ''} ${disabled ? 'bg-light' : ''}`}
        style={{
          cursor: disabled ? 'not-allowed' : 'pointer',
          minHeight: size === 'sm' ? '31px' : compact ? '38px' : '42px',
          paddingTop: size === 'sm' ? '4px' : compact ? '6px' : '8px',
          paddingBottom: size === 'sm' ? '4px' : compact ? '6px' : '8px',
          paddingLeft: size === 'sm' ? '8px' : '12px',
          paddingRight: size === 'sm' ? '8px' : '12px',
          fontSize: size === 'sm' ? '0.8125rem' : 'inherit',
          backgroundImage: 'none',
          borderColor: showCalendar || isFocused ? 'var(--bs-primary, #604beb)' : 'var(--bs-border-color)',
          boxShadow: showCalendar || isFocused ? '0 0 0 0.15rem rgba(96, 75, 235, 0.15)' : 'none',
          transition: 'border-color 0.15s ease-in-out, box-shadow 0.15s ease-in-out',
          backgroundColor: disabled ? 'var(--bs-secondary-bg, #f1f5f9)' : undefined,
          ...style,
        }}
      >
        <div className="flex-grow-1 text-truncate" style={{ minWidth: 0 }}>
          {normalizedValue ? (
            <span style={{ color: 'inherit' }}>{formatDateForDisplay(normalizedValue)}</span>
          ) : (
            <span className="text-muted">{type === 'datetime-local' ? 'dd-mm-yyyy --:-- --' : 'dd-mm-yyyy'}</span>
          )}

          {/* Hidden input to support standard form behaviors and refs */}
          <input
            ref={inputRef}
            type="text"
            name={name}
            value={normalizedValue || ''}
            readOnly
            required={required}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            style={{ position: 'absolute', opacity: 0, width: 1, height: 1, pointerEvents: 'none' }}
            {...rest}
          />
        </div>

        <div className="d-flex align-items-center ms-auto flex-shrink-0">
          {normalizedValue && !disabled && (
            <IconifyIcon
              icon="solar:close-circle-bold-duotone"
              className="cursor-pointer text-danger fs-18 me-1 date-clear-btn"
              onClick={handleClear}
            />
          )}
          <IconifyIcon
            icon="solar:calendar-broken"
            className="text-muted fs-16"
            style={{ pointerEvents: 'none' }}
          />
        </div>
      </div>

      {/* Custom Calendar Dropdown Popup */}
      {mounted && showCalendar && !disabled && typeof document !== 'undefined' && createPortal(
        <div
          ref={popoverRef}
          className="position-absolute custom-calendar-popover"
          style={{
            top: `${coords.top}px`,
            left: `${coords.left}px`,
            width: `${coords.width}px`,
            zIndex: 99999,
            padding: '12px',
            minWidth: '280px',
            maxWidth: '300px',
            background: 'var(--bs-body-bg, #1a202c)',
            border: '1px solid var(--bs-border-color, #2d3748)',
            borderRadius: '8px',
            boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.3), 0 4px 6px -2px rgba(0, 0, 0, 0.15)',
          }}
        >
          {/* Month/Year selector header */}
          <div className="d-flex align-items-center justify-content-between mb-2">
            <div className="d-flex align-items-center gap-2">
              {/* Custom Month Dropdown */}
              <div className="position-relative">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    setShowMonthDropdown(prev => !prev)
                    setShowYearDropdown(false)
                  }}
                  className="btn btn-sm d-flex align-items-center gap-1 fw-bold text-body border-0 shadow-none p-1 month-dropdown-btn"
                  style={{ fontSize: '0.875rem' }}
                >
                  {MONTHS[currentMonth]}
                  <IconifyIcon icon="solar:alt-arrow-down-broken" className="fs-12 text-muted" />
                </button>
                {showMonthDropdown && (
                  <div
                    className="position-absolute start-0 mt-1 month-dropdown-menu custom-scrollbar"
                    style={{
                      zIndex: 10000,
                      background: 'var(--bs-body-bg, #1a202c)',
                      border: '1px solid var(--bs-border-color, #2d3748)',
                      borderRadius: '8px',
                      boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.3), 0 4px 6px -2px rgba(0, 0, 0, 0.15)',
                      padding: '4px',
                      minWidth: '120px',
                      maxHeight: '240px',
                      overflowY: 'auto',
                    }}
                  >
                    {MONTHS.map((m, idx) => {
                      const disabledMonth = isMonthOptionDisabled(idx)
                      return (
                        <button
                          key={m}
                          type="button"
                          disabled={disabledMonth}
                          onClick={(e) => {
                            if (disabledMonth) return
                            e.stopPropagation()
                            setCurrentMonth(idx)
                            setShowMonthDropdown(false)
                          }}
                          className={`btn btn-sm w-100 text-start border-0 py-1.5 px-3 rounded-2 select-option-btn ${currentMonth === idx ? 'active-option' : ''}`}
                          style={{
                            fontSize: '0.8125rem',
                            opacity: disabledMonth ? 0.35 : 1,
                            cursor: disabledMonth ? 'not-allowed' : 'pointer',
                            transition: 'background 0.15s ease',
                          }}
                        >
                          {m}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>

              {/* Custom Year Dropdown */}
              <div className="position-relative">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    setShowYearDropdown(prev => !prev)
                    setShowMonthDropdown(false)
                  }}
                  className="btn btn-sm d-flex align-items-center gap-1 fw-bold text-body border-0 shadow-none p-1 year-dropdown-btn"
                  style={{ fontSize: '0.875rem' }}
                >
                  {currentYear}
                  <IconifyIcon icon="solar:alt-arrow-down-broken" className="fs-12 text-muted" />
                </button>
                {showYearDropdown && (
                  <div
                    ref={yearMenuRef}
                    className="position-absolute start-0 mt-1 year-dropdown-menu custom-scrollbar"
                    style={{
                      zIndex: 10000,
                      background: 'var(--bs-body-bg, #1a202c)',
                      border: '1px solid var(--bs-border-color, #2d3748)',
                      borderRadius: '8px',
                      boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.3), 0 4px 6px -2px rgba(0, 0, 0, 0.15)',
                      padding: '4px',
                      minWidth: '100px',
                      maxHeight: '200px',
                      overflowY: 'auto',
                    }}
                  >
                    {YEARS.map((y) => {
                      const disabledYear = isYearOptionDisabled(y)
                      return (
                        <button
                          key={y}
                          type="button"
                          data-year={y}
                          disabled={disabledYear}
                          onClick={(e) => {
                            if (disabledYear) return
                            e.stopPropagation()
                            setCurrentYear(y)
                            setShowYearDropdown(false)
                          }}
                          className={`btn btn-sm w-100 text-start border-0 py-1.5 px-3 rounded-2 select-option-btn ${currentYear === y ? 'active-option' : ''}`}
                          style={{
                            fontSize: '0.8125rem',
                            opacity: disabledYear ? 0.35 : 1,
                            cursor: disabledYear ? 'not-allowed' : 'pointer',
                            transition: 'background 0.15s ease',
                          }}
                        >
                          {y}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="d-flex align-items-center gap-1">
              <button
                type="button"
                onClick={handlePrevMonth}
                disabled={isPrevMonthDisabled}
                className="btn btn-link p-1 text-muted border-0 hover-primary shadow-none"
                style={{ opacity: isPrevMonthDisabled ? 0.3 : 1, cursor: isPrevMonthDisabled ? 'not-allowed' : 'pointer' }}
              >
                <IconifyIcon icon="solar:alt-arrow-left-broken" className="fs-18" />
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                disabled={isNextMonthDisabled}
                className="btn btn-link p-1 text-muted border-0 hover-primary shadow-none"
                style={{ opacity: isNextMonthDisabled ? 0.3 : 1, cursor: isNextMonthDisabled ? 'not-allowed' : 'pointer' }}
              >
                <IconifyIcon icon="solar:alt-arrow-right-broken" className="fs-18" />
              </button>
            </div>
          </div>

          {/* Days Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px', textAlign: 'center' }} className="mb-2">
            {/* Weekdays */}
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((w) => (
              <small key={w} className="text-muted fw-semibold py-1">
                {w}
              </small>
            ))}

            {/* Days */}
            {generateCalendarDays().map(({ day, month, year, isCurrentMonth }) => {
              const selected = isSelectedDay(day, month, year)
              const today = isTodayDay(day, month, year)
              const disabledCell = isDateDisabled(day, month, year)

              return (
                <button
                  key={`${year}-${month}-${day}`}
                  type="button"
                  disabled={disabledCell}
                  onClick={() => handleDayClick(day, month, year)}
                  className={`custom-calendar-day-btn d-flex align-items-center justify-content-center ${selected ? 'selected-day' : ''} ${today ? 'today-day' : ''}`}
                  style={{
                    height: '32px',
                    width: '32px',
                    margin: 'auto',
                    fontSize: '0.8125rem',
                    color: selected
                      ? '#fff'
                      : !isCurrentMonth
                        ? 'var(--bs-secondary-color, #6c757d)'
                        : 'var(--bs-body-color, #212529)',
                    opacity: !isCurrentMonth ? 0.35 : 1,
                    cursor: disabledCell ? 'not-allowed' : 'pointer',
                  }}
                >
                  {day}
                </button>
              )
            })}
          </div>

          {/* Time Picker Section (if datetime-local) */}
          {type === 'datetime-local' && (
            <div className="d-flex align-items-center justify-content-between border-top border-secondary-subtle pt-2 mt-2 gap-2 mb-2">
              <small className="text-muted">Time:</small>
              <div className="d-flex align-items-center gap-1">
                <input
                  type="number"
                  min="0"
                  max="23"
                  value={String(currentHour).padStart(2, '0')}
                  onChange={handleHourChange}
                  className="form-control form-control-sm text-center shadow-none"
                  style={{ width: '50px', backgroundColor: 'var(--bs-secondary-bg)', color: 'var(--bs-body-color)', border: '1px solid var(--bs-border-color)' }}
                />
                <span>:</span>
                <input
                  type="number"
                  min="0"
                  max="59"
                  value={String(currentMinute).padStart(2, '0')}
                  onChange={handleMinuteChange}
                  className="form-control form-control-sm text-center shadow-none"
                  style={{ width: '50px', backgroundColor: 'var(--bs-secondary-bg)', color: 'var(--bs-body-color)', border: '1px solid var(--bs-border-color)' }}
                />
              </div>
            </div>
          )}

          {/* Footer actions */}
          <div className="d-flex align-items-center justify-content-between border-top border-secondary-subtle pt-2 mt-2">
            <button
              type="button"
              onClick={handleClear}
              className="btn btn-sm btn-link text-danger p-0 border-0 shadow-none text-decoration-none"
              style={{ fontSize: '0.8125rem', fontWeight: '600' }}
            >
              Clear
            </button>

            {type === 'datetime-local' ? (
              <button
                type="button"
                onClick={() => setShowCalendar(false)}
                className="btn btn-sm btn-primary px-3 shadow-none border-0"
                style={{ fontSize: '0.8125rem', fontWeight: '600', backgroundColor: 'var(--bs-primary, #604beb)' }}
              >
                Done
              </button>
            ) : (
              <button
                type="button"
                disabled={isTodayDisabled}
                onClick={handleTodayClick}
                className="btn btn-sm btn-link text-primary p-0 border-0 shadow-none text-decoration-none"
                style={{
                  fontSize: '0.8125rem',
                  fontWeight: '600',
                  color: 'var(--bs-primary, #604beb)',
                  opacity: isTodayDisabled ? 0.35 : 1,
                  cursor: isTodayDisabled ? 'not-allowed' : 'pointer',
                }}
              >
                Today
              </button>
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}

export default UniversalDatePicker
