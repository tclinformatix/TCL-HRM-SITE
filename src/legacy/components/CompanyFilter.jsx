import React, { useEffect, useLayoutEffect, useRef } from 'react'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect

const extractValue = (item, key) => {
  if (!item) return ''
  if (typeof key === 'function') return key(item)
  if (typeof key === 'string' && item[key] !== undefined) return item[key]
  return item?.value ?? item?.id ?? item?.company_id ?? ''
}

const defaultCompanyValueKey = (item) => item?.value ?? item?.id ?? item?.company_id ?? ''
const defaultCompanyLabelKey = (item) => item?.label ?? item?.company_name ?? item?.name ?? item?.company ?? ''

/**
 * CompanyFilter is a global form field component designed to sit directly inside filter panels/containers or modals.
 * It is non-clearable by default to enforce an active company context.
 *
 * Global Single-Company Auto-Handling:
 * When `autoHideIfSingle={true}` (default) and `options.length <= 1`:
 * 1. Automatically propagates the single company value to `onChange` if not already set.
 * 2. Emits a hidden input (`<input type="hidden" ... />`) so forms and DOM still contain the field.
 * 3. Intelligently collapses its dedicated parent wrapper (e.g. `<Col>` or `<div className="mb-3">`) if it
 *    contains no other visible sibling controls, eliminating blank layout gaps across all caller instances.
 */
const CompanyFilter = ({
  options = [],
  value = '',
  onChange,
  disabled = false,
  required = true,
  isClearable = false,
  label = 'Company',
  placeholder = 'Select Company',
  className = 'h-100 w-100 d-flex flex-column',
  truncateLength = 30,
  valueKey,
  labelKey,
  autoHideIfSingle = true,
  name = 'company',
  ...rest
}) => {
  const hiddenInputRef = useRef(null)

  const resolvedValueKey = valueKey !== undefined ? valueKey : defaultCompanyValueKey
  const resolvedLabelKey = labelKey !== undefined ? labelKey : defaultCompanyLabelKey

  const singleCompany = options.length === 1 ? options[0] : null
  const singleValue = singleCompany ? String(extractValue(singleCompany, valueKey)) : ''

  // Single-company internal pass-through: if only 1 company exists and value is unset, notify parent
  useEffect(() => {
    if (options.length === 1 && (!value || value === '')) {
      if (typeof onChange === 'function' && singleValue) {
        const syntheticEvent = {
          target: { name, value: singleValue },
          currentTarget: { name, value: singleValue },
          value: singleValue,
          toString: () => singleValue,
        }
        onChange(syntheticEvent)
      }
    }
  }, [options, value, onChange, singleValue, name])

  // Intelligently collapse dedicated parent wrapper (Col, mb-3, etc.) when single
  useIsomorphicLayoutEffect(() => {
    if (typeof window === 'undefined') return
    const el = hiddenInputRef.current
    if (!el) return

    const parent = el.parentElement
    if (autoHideIfSingle && options.length <= 1 && parent) {
      const visibleSiblings = Array.from(parent.children).filter(
        (child) => child !== el && child.tagName !== 'SCRIPT' && child.style.display !== 'none'
      )
      if (visibleSiblings.length === 0) {
        parent.style.setProperty('display', 'none', 'important')
        return () => {
          parent.style.removeProperty('display')
        }
      }
    }
  }, [autoHideIfSingle, options.length])

  // When auto-hide is enabled and there is 1 or fewer companies, render hidden input
  if (autoHideIfSingle && options.length <= 1) {
    return (
      <input
        type="hidden"
        ref={hiddenInputRef}
        name={name}
        value={value || singleValue}
        data-company-filter="true"
      />
    )
  }

  const isFieldDisabled = disabled || options.length <= 1

  return (
    <UniversalSearchableDropdown
      className={className}
      options={options}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      label={label}
      showIcon={false}
      required={required}
      disabled={isFieldDisabled}
      isClearable={isClearable}
      truncateLength={truncateLength}
      valueKey={resolvedValueKey}
      labelKey={resolvedLabelKey}
      data-company-filter="true"
      {...rest}
    />
  )
}

CompanyFilter.displayName = 'CompanyFilter'

export default CompanyFilter
