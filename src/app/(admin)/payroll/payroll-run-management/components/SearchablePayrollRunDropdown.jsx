'use client'

import { useMemo } from 'react'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

const SearchablePayrollRunDropdown = ({
  payrollRuns,
  selectedRuns,
  onSelect,
  onRemove,
  placeholder = 'Search and select payroll runs...',
  baseRunId = null,
}) => {
  const availableRuns = useMemo(() => {
    return (payrollRuns || []).filter((run) => run.id !== baseRunId)
  }, [payrollRuns, baseRunId])

  const options = useMemo(() => {
    return availableRuns.map((run) => ({
      value: run.id.toString(),
      label: `${run.run_name} (${run.pay_period_name || 'N/A'} - ${run.company_name || 'N/A'})`,
      ...run,
    }))
  }, [availableRuns])

  const normalizedSelectedRuns = useMemo(() => {
    return (selectedRuns || []).map((id) => id.toString())
  }, [selectedRuns])

  const handleMultiChange = (e) => {
    const next = (e?.target?.value || []).map((id) => id.toString())
    const prev = normalizedSelectedRuns

    const added = next.filter((id) => !prev.includes(id))
    const removed = prev.filter((id) => !next.includes(id))

    added.forEach((id) => onSelect?.(id))
    removed.forEach((id) => onRemove?.(id))
  }

  return (
    <UniversalSearchableDropdown
      options={options}
      value={normalizedSelectedRuns}
      onChange={handleMultiChange}
      placeholder={placeholder}
      name="compare_payroll_runs"
      labelKey="label"
      valueKey="value"
      isMulti
      icon="solar:calculator-broken"
      showIcon
      showLabelAndValue={false}
      searchByBothKeys
      renderInPortal
    />
  )
}

export default SearchablePayrollRunDropdown
