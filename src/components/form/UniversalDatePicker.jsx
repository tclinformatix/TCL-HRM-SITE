import React, { useRef, useState } from 'react'
import { Form } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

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
  type = 'date',
  ...rest
}) => {
  const inputRef = useRef(null)
  const [isFocused, setIsFocused] = useState(false)

  const handleContainerClick = (e) => {
    // Avoid triggering if the click was on the clear icon
    if (e.target.closest('.date-clear-btn')) return
    if (disabled || !inputRef.current) return

    try {
      if (typeof inputRef.current.showPicker === 'function') {
        inputRef.current.showPicker()
      } else {
        inputRef.current.focus()
      }
    } catch (err) {
      inputRef.current.focus()
    }
  }

  const handleClear = (e) => {
    e.stopPropagation()
    if (disabled) return
    if (onChange) {
      onChange({
        target: {
          name,
          value: '',
        },
      })
    }
  }

  return (
    <div className={`position-relative w-100 ${className}`}>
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
          borderColor: isFocused ? 'var(--bs-primary, #604beb)' : 'var(--bs-border-color)',
          boxShadow: isFocused ? '0 0 0 0.15rem rgba(96, 75, 235, 0.15)' : 'none',
          transition: 'border-color 0.15s ease-in-out, box-shadow 0.15s ease-in-out',
          backgroundColor: disabled ? 'var(--bs-secondary-bg, #f1f5f9)' : undefined,
          ...style,
        }}
      >
        <div className="d-flex align-items-center flex-grow-1" style={{ minWidth: 0 }}>
          <input
            ref={inputRef}
            type={type}
            name={name}
            value={value || ''}
            onChange={onChange}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            disabled={disabled}
            required={required}
            min={min}
            max={max}
            className="w-100 border-0 bg-transparent p-0 outline-none universal-date-input"
            style={{
              color: value ? 'inherit' : 'var(--bs-secondary-color, #6c757d)',
              fontSize: 'inherit',
              cursor: disabled ? 'not-allowed' : 'pointer',
              outline: 'none',
            }}
            {...rest}
          />
        </div>

        <div className="d-flex align-items-center ms-auto flex-shrink-0">
          {value && !disabled && (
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
    </div>
  )
}

export default UniversalDatePicker
