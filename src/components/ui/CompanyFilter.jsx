import React from 'react'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

const defaultCompanyValueKey = (item) => item?.value ?? item?.id ?? item?.company_id ?? ''
const defaultCompanyLabelKey = (item) => item?.label ?? item?.company_name ?? item?.name ?? item?.company ?? ''

/**
 * CompanyFilter is a global form field component designed to sit directly inside filter panels/containers.
 * It is non-clearable by default to enforce an active company context.
 * Automatically disabled if there is only 1 (or 0) company to select.
 *
 * Companies reach this component in two shapes and it has to read both. Some callers pass the
 * raw API list, where the name is `company_name` on an ERP snapshot and `name` on an HRM
 * company; others pass it through `useOpt`, which normalises to `{value, label}`. A single
 * hardcoded key silently loses one of those — the dropdown renders a row of blank labels while
 * a company is in fact selected, which reads as "the company filter never loaded". So the
 * defaults resolve through the shapes in order of specificity instead. Pass `valueKey` /
 * `labelKey` explicitly to override.
 */
const defaultValueKey = (company) => company?.value ?? company?.id ?? ''
const defaultLabelKey = (company) =>
  company?.label || company?.company_name || company?.name || ''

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
