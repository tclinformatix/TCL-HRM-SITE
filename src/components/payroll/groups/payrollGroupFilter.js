/**
 * Payroll group filtering, shared by the run records sheet and the disbursement tabs.
 *
 * The records sheet filters its loaded rows in the browser, the disbursement lists send
 * `payroll_group_id`, and the run's Payroll Report export uses groups to pre-tick employees
 * (the report itself only ever receives the resulting employee ids).
 */

/** `?groups=` in the URL ↔ an array of group id strings. */
export const parseGroupParam = (value) => String(value || '')
  .split(',').map((s) => s.trim()).filter(Boolean)

export const groupParam = (ids = []) => (ids.length ? ids.join(',') : null)

/** The set of employee pks in any of the selected groups, or `null` for "no group filter". */
export const membersOf = (groups = [], selectedIds = []) => {
  if (!selectedIds.length) return null
  const wanted = new Set(selectedIds.map(String))
  const members = new Set()
  groups.forEach((group) => {
    if (wanted.has(String(group.id))) (group.employee_ids || []).forEach((id) => members.add(String(id)))
  })
  return members
}

/**
 * Records whose employee is in any selected group; all of them when none is selected.
 * `key` is the field (or a function) giving a record's employee pk — the employee code.
 */
export const filterRecordsByGroups = (records = [], groups = [], selectedIds = [], key = 'employee') => {
  const members = membersOf(groups, selectedIds)
  if (!members) return records
  const pkOf = typeof key === 'function' ? key : (record) => record?.[key]
  return records.filter((record) => members.has(String(pkOf(record))))
}
