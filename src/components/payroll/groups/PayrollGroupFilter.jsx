'use client'

import { useEffect, useState } from 'react'

import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import BaseURL from '@/components/utils/BaseURL'
import { handleApiError } from '@/utils/api'
import { secureTokenManager } from '@/utils/secureTokenManager'

/**
 * The company's active payroll groups with their member pks. Failure (no access, network)
 * yields no groups, which hides the filter rather than breaking the page around it.
 */
export const usePayrollGroups = (companyId) => {
  const [groups, setGroups] = useState([])
  useEffect(() => {
    if (!companyId) { setGroups([]); return undefined }
    let live = true
    const token = secureTokenManager.getToken('access_token')
    fetch(`${BaseURL}/api/service_payroll/payroll-groups/options/?company_id=${encodeURIComponent(companyId)}`, {
      headers: { Authorization: token ? `Bearer ${token}` : '' },
    })
      .then(handleApiError)
      .then((rows) => { if (live) setGroups(Array.isArray(rows) ? rows : []) })
      .catch(() => { if (live) setGroups([]) })
    return () => { live = false }
  }, [companyId])
  return groups
}

/** Multi-select "Groups" filter; renders nothing when the company has no groups. */
const PayrollGroupFilter = ({ groups = [], value = [], onChange, width = '220px', size = 'sm' }) => {
  if (!groups.length) return null
  return (
    <div style={{ width, maxWidth: '100%' }} data-testid="payroll-group-filter">
      <UniversalSearchableDropdown
        name="payroll_group_filter"
        isMulti
        options={groups.map((g) => ({ value: String(g.id), label: `${g.name} (${(g.employee_ids || []).length})` }))}
        value={value}
        onChange={(e) => onChange((e.target.value || []).map(String))}
        placeholder="All Groups"
        valueKey="value"
        labelKey="label"
        size={size}
        truncateLength={18}
      />
    </div>
  )
}

export default PayrollGroupFilter
