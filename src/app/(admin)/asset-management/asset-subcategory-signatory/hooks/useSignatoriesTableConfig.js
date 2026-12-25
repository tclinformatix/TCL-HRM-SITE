import { useMemo } from 'react'
import { makeTextColumn } from '@/core'

export const useSignatoriesTableConfig = () => {
  const columns = useMemo(
    () => [
      makeTextColumn({
        key: 'employee_id',
        label: 'Employee ID',
        weight: 'medium',
        tone: 'emphasis',
        fallbackKeys: ['id', 'pk'],
        underlineOnHover: true,
      }),
      makeTextColumn({
        key: 'employee_full_name',
        label: 'Name',
        weight: 'medium',
        tone: 'emphasis',
        fallbackKeys: ['name', 'employee_name'],
        emptyText: 'Unnamed Employee',
      }),
      makeTextColumn({
        key: 'employee_designation_title',
        label: 'Designation',
        tone: 'muted',
        fallbackKeys: ['designation', 'designation_name'],
      }),
    ],
    [],
  )

  return { columns }
}
