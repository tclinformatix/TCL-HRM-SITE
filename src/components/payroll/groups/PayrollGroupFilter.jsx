'use client'

import { useEffect, useState } from 'react'

import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { http } from '@/utils/httpClient'

/**
 * The company's active payroll groups with their member pks. Failure (no access, network)
 * yields no groups, which hides the filter rather than breaking the page around it.
 */
export const usePayrollGroups = (companyId) => {
  const [groups, setGroups] = useState([])
  useEffect(() => {
    if (!companyId) { setGroups([]); return undefined }
    let live = true
    http
      .get('/api/service_payroll/payroll-groups/options/', {
        params: { company_id: companyId },
      })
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
