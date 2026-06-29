'use client'

import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { useMemo } from 'react'

/**
 * SearchableEmployeeDropdown Component
 * Reusable dropdown component for employee selection with search functionality
 */
const SearchableEmployeeDropdown = ({
  employees,
  value,
  onChange,
  placeholder = 'Select Employee',
  isInvalid = false,
  name = 'employee',
  disabled = false,
}) => {
  const options = useMemo(() => {
    return (employees || []).map((employee) => ({
      employee_id: employee.employee_id,
      display_name: `${employee.employee_full_name} (${employee.employee_id})${employee.employee_designation_name ? ` - ${employee.employee_designation_name}` : ''}`,
      ...employee,
    }))
  }, [employees])

  return (
    <UniversalSearchableDropdown
      options={options}
      value={value}
      onChange={(e) => {
        if (typeof onChange === 'function') {
          onChange({
            target: {
              name,
              value: e?.target?.value ?? '',
            },
          })
        }
      }}
      placeholder={placeholder}
      name={name}
      labelKey="display_name"
      valueKey="employee_id"
      isInvalid={isInvalid}
      disabled={disabled}
      icon="solar:user-broken"
      showIcon
      showLabelAndValue={false}
      searchByBothKeys
    />
  )
}

export default SearchableEmployeeDropdown
