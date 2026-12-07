/**
 * Who the Payroll Report export ticks, from the modal's filters.
 *
 * Locations decide who is listed; designations and payroll groups decide who starts ticked;
 * the user's own ticks in the Employees list (overrides) win over both.
 */
import { membersOf } from '@/components/payroll/groups/payrollGroupFilter'

export const NO_DESIGNATION = 'No Designation'

/** The designations among `employees`, sorted, as checkbox-list items with head counts. */
export const designationOptions = (employees = []) => {
  const counts = new Map()
  employees.forEach((emp) => {
    const title = emp.designation || NO_DESIGNATION
    counts.set(title, (counts.get(title) || 0) + 1)
  })
  return [...counts.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([title, count]) => ({ id: title, name: title, subtitle: `${count} employee(s)` }))
}

/**
 * Ids of the ticked employees.
 * - `excludedDesignations`: designation titles the user unticked.
 * - `groups` / `selectedGroups`: when any group is picked, only its members start ticked.
 * - `overrides`: `{ [employeeId]: boolean }` — manual ticks/unticks, applied last.
 */
export const selectedEmployeeIds = ({
  employees = [],
  excludedDesignations = [],
  groups = [],
  selectedGroups = [],
  overrides = {},
}) => {
  const excluded = new Set(excludedDesignations)
  const members = membersOf(groups, selectedGroups)
  return employees
    .filter((emp) => {
      const manual = overrides[emp.id]
      if (manual !== undefined) return manual
      if (excluded.has(emp.designation || NO_DESIGNATION)) return false
      return !members || members.has(String(emp.id))
    })
    .map((emp) => emp.id)
}
