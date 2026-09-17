'use client'

import { useCallback, useMemo } from 'react'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { costCenterApi } from '@/app/(admin)/accounting/accounting-configuration/utils/costCenterApi'

/**
 * Server-search picker for a single Cost Center.
 *
 * Thin wrapper over `UniversalSearchableDropdown`, sibling to `AccountPicker` — same shape,
 * sourced from `costCenterApi.getAll(companyId, { search })` instead of the chart of accounts.
 * Active centres only by default, since an inactive one should not become anyone's new default.
 *
 * Props:
 *  - companyId                 : UUID company id used to scope the search.
 *  - value                     : selected cost centre id.
 *  - onChange(id)              : called with the selected id ('' when cleared).
 *  - initialName                : the saved centre's name, so a persisted value renders in
 *                                 edit mode before the user searches.
 *  - label, required, disabled, placeholder, isInvalid, size.
 */
const CostCenterPicker = ({
  companyId,
  value,
  onChange,
  initialName = null,
  label = null,
  required = false,
  disabled = false,
  placeholder = 'Search cost center by name…',
  isInvalid = false,
  size = null,
}) => {
  const buildLabel = (cc) => [
    cc.cost_center_name,
    cc.cost_center_location_name ? `· ${cc.cost_center_location_name}` : '',
    cc.cost_center_project_name ? `· ${cc.cost_center_project_name}` : '',
  ].filter(Boolean).join(' ')

  const fetchOptions = useCallback(
    async (search) => {
      if (!companyId) return { results: [], next: false }
      try {
        const res = await costCenterApi.getAll(companyId, { isActive: true, search: (search || '').trim() || undefined })
        const list = Array.isArray(res?.data) ? res.data : []
        const results = list.map((cc) => ({ value: String(cc.id), label: buildLabel(cc) }))
        return { results, next: false }
      } catch {
        return { results: [], next: false }
      }
    },
    [companyId],
  )

  const initialOption = useMemo(() => {
    if (value == null || value === '' || !initialName) return null
    return { value: String(value), label: initialName }
  }, [value, initialName])

  return (
    <UniversalSearchableDropdown
      name="cost_center"
      label={label}
      value={value != null ? String(value) : ''}
      onChange={(e) => onChange?.(e.target.value)}
      fetchOptions={fetchOptions}
      initialOption={initialOption}
      placeholder={placeholder}
      emptyPlaceholder="Type to search cost centers…"
      required={required}
      disabled={disabled || !companyId}
      isInvalid={isInvalid}
      size={size}
      showIcon={false}
      serverSearch
    />
  )
}

export default CostCenterPicker
