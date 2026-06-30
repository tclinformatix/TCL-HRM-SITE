import { useMemo } from 'react'

export const useSignatoriesTableConfig = () => {
  const columns = useMemo(
    () => [
      {
        key: 'employee_id',
        label: 'Employee ID',
        underlineOnHover: true,
        render: (value, record) => {
          const empId = record?.employee_id || record?.id || record?.pk || ''
          return <span className="fw-medium text-dark">{empId || '—'}</span>
        },
      },
      {
        key: 'employee_full_name',
        label: 'Name',
        render: (value, record) => {
          const name = record?.employee_full_name || record?.name || record?.employee_name || ''
          return <span className="fw-medium text-dark">{name || 'Unnamed Employee'}</span>
        },
      },
      {
        key: 'employee_designation_title',
        label: 'Designation',
        render: (value, record) => {
          const designation = record?.employee_designation_title || record?.designation || record?.designation_name || ''
          return <span className="text-muted">{designation || '—'}</span>
        },
      },
    ],
    [],
  )

  return { columns }
}
