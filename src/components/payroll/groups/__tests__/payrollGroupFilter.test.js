import { describe, expect, it } from 'vitest'

import {
  filterRecordsByGroups, groupParam, membersOf, parseGroupParam,
} from '../payrollGroupFilter'
import { toPickerItems } from '@/app/(admin)/payroll/payroll-groups/utils/pickerItems'
import { toPayload } from '@/app/(admin)/payroll/payroll-groups/utils/payrollGroupApi'

const groups = [
  { id: 1, name: 'Operators', employee_ids: ['E1', 'E2'] },
  { id: 2, name: 'Drivers', employee_ids: ['E3'] },
  { id: 3, name: 'Empty', employee_ids: [] },
]
const records = [
  { id: 10, employee: 'E1' }, { id: 11, employee: 'E2' },
  { id: 12, employee: 'E3' }, { id: 13, employee: 'E4' },
]

describe('membersOf', () => {
  it('is null when no group is selected — no filter at all', () => {
    expect(membersOf(groups, [])).toBeNull()
  })
  it('is the union of the selected groups', () => {
    expect([...membersOf(groups, ['1', '2'])].sort()).toEqual(['E1', 'E2', 'E3'])
  })
})

describe('filterRecordsByGroups', () => {
  it('keeps everything with no selection', () => {
    expect(filterRecordsByGroups(records, groups, [])).toBe(records)
  })
  it('keeps only members of one group', () => {
    expect(filterRecordsByGroups(records, groups, ['2']).map((r) => r.id)).toEqual([12])
  })
  it('keeps members of any selected group', () => {
    expect(filterRecordsByGroups(records, groups, ['1', '2']).map((r) => r.id)).toEqual([10, 11, 12])
  })
  it('an empty group selected alone shows nobody', () => {
    expect(filterRecordsByGroups(records, groups, ['3'])).toEqual([])
  })
  it('reads the employee with a key function', () => {
    const rows = [{ employee_id_display: 'E3' }, { employee: 'E1' }]
    const kept = filterRecordsByGroups(rows, groups, ['2'], (r) => r.employee_id_display || r.employee)
    expect(kept).toEqual([{ employee_id_display: 'E3' }])
  })
  it('ignores a selected id that no longer exists', () => {
    expect(filterRecordsByGroups(records, groups, ['99'])).toEqual([])
  })
})

describe('URL param', () => {
  it('round-trips', () => {
    expect(parseGroupParam(groupParam(['1', '2']))).toEqual(['1', '2'])
  })
  it('drops blanks and clears with no ids', () => {
    expect(parseGroupParam(' 1, ,2 ')).toEqual(['1', '2'])
    expect(parseGroupParam(null)).toEqual([])
    expect(groupParam([])).toBeNull()
  })
})

describe('group form', () => {
  it('flags employees who are in another group, not in this one', () => {
    const items = toPickerItems([
      { id: 'E1', name: 'A', group: { id: 5, name: 'Drivers' } },
      { id: 'E2', name: 'B', group: { id: 7, name: 'Operators' } },
      { id: 'E3', name: 'C', group: null, location: 'Plant', department: 'Ops' },
    ], 7)
    expect(items[0].pills[0].text).toBe('In Drivers')
    expect(items[1].pills).toEqual([])
    expect(items[2]).toMatchObject({ id: 'E3', subtitle: 'Plant · Ops', pills: [] })
  })
  it('sends employee codes as strings and trims the name', () => {
    expect(toPayload({ company: '4', name: ' Ops ', employee_ids: ['E1'], move_existing: 1 }))
      .toEqual({
        company: 4, name: 'Ops', description: '', is_active: true,
        employee_ids: ['E1'], move_existing: true,
      })
  })
})
