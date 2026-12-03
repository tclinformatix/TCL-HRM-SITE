import { describe, expect, it } from 'vitest'

import { NO_DESIGNATION, designationOptions, selectedEmployeeIds } from '../exportEmployeeSelection'

const employees = [
  { id: 'E1', designation: 'Operator' },
  { id: 'E2', designation: 'Operator' },
  { id: 'E3', designation: 'Driver' },
  { id: 'E4', designation: null },
]
const groups = [
  { id: 1, name: 'Night Shift', employee_ids: ['E1', 'E3'] },
  { id: 2, name: 'Drivers', employee_ids: ['E3'] },
]

describe('designationOptions', () => {
  it('lists each designation once, sorted, with head counts', () => {
    expect(designationOptions(employees)).toEqual([
      { id: 'Driver', name: 'Driver', subtitle: '1 employee(s)' },
      { id: NO_DESIGNATION, name: NO_DESIGNATION, subtitle: '1 employee(s)' },
      { id: 'Operator', name: 'Operator', subtitle: '2 employee(s)' },
    ])
  })
})

describe('selectedEmployeeIds', () => {
  it('ticks everyone by default', () => {
    expect(selectedEmployeeIds({ employees })).toEqual(['E1', 'E2', 'E3', 'E4'])
  })

  it('unticks employees of an unticked designation', () => {
    expect(selectedEmployeeIds({ employees, excludedDesignations: ['Operator'] })).toEqual(['E3', 'E4'])
    expect(selectedEmployeeIds({ employees, excludedDesignations: [NO_DESIGNATION] })).toEqual(['E1', 'E2', 'E3'])
  })

  it('ticks only members of any selected group', () => {
    expect(selectedEmployeeIds({ employees, groups, selectedGroups: ['1'] })).toEqual(['E1', 'E3'])
    expect(selectedEmployeeIds({ employees, groups, selectedGroups: ['1', '2'] })).toEqual(['E1', 'E3'])
  })

  it('combines designations and groups', () => {
    expect(selectedEmployeeIds({
      employees, groups, selectedGroups: ['1'], excludedDesignations: ['Driver'],
    })).toEqual(['E1'])
  })

  it('lets manual ticks override the filters', () => {
    expect(selectedEmployeeIds({
      employees, groups, selectedGroups: ['2'], overrides: { E1: true, E3: false },
    })).toEqual(['E1'])
  })
})
