import React from 'react'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

/**
 * CompanyFilter is a global form field component designed to sit directly inside filter panels/containers.
 * It is non-clearable by default to enforce an active company context.
 * Automatically disabled if there is only 1 (or 0) company to select.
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
  valueKey = 'id',
  labelKey = 'name',
  disableWhenSingle = true,
  ...rest
}) => {
  const isFieldDisabled = disabled || (disableWhenSingle && options.length <= 1)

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
      valueKey={valueKey}
      labelKey={labelKey}
      {...rest}
    />
  )
}

export default CompanyFilter
