import React from 'react'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

const defaultCompanyValueKey = (item) => item?.value ?? item?.id ?? item?.company_id ?? ''
const defaultCompanyLabelKey = (item) => item?.label ?? item?.company_name ?? item?.name ?? item?.company ?? ''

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
  valueKey,
  labelKey,
  ...rest
}) => {
  const isFieldDisabled = disabled || options.length <= 1

  const resolvedValueKey = valueKey !== undefined ? valueKey : defaultCompanyValueKey
  const resolvedLabelKey = labelKey !== undefined ? labelKey : defaultCompanyLabelKey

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
      {...rest}
    />
  )
}

export default CompanyFilter
