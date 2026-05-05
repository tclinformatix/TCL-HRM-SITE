import { useMemo } from 'react'

const getEmployeeLabel = (emp) => {
  if (!emp) return '—'
  const name = emp.employee_full_name || emp.full_name || ''
  const id = emp.employee_id || emp.id || ''
  return name && id ? `${name} (${id})` : name || id || '—'
}

export const useAssetMaintainerTableConfig = ({
  permissions,
  onView,
  onDelete,
  onHistory,
}) => {
  const columns = useMemo(
    () => [
      { key: 'id', label: 'ID' },
      { key: 'category_name', label: 'Category', render: (value) => <span>{value || '—'}</span> },
      {
        key: 'sub_category_name',
        label: 'Sub Category',
        render: (value) => <span className="entity-name-link fw-medium text-dark">{value || '—'}</span>,
      },
      {
        key: 'employee',
        label: 'Employee',
        render: (value) => (
          <div>
            <div className="fw-medium text-dark">{getEmployeeLabel(value)}</div>
            <div className="text-muted small">{value?.employee_designation_title || '—'}</div>
          </div>
        ),
      },
    ],
    [],
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View',
        icon: 'solar:eye-broken',
        variant: 'soft-primary',
        onClick: onView,
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-minimalistic-broken',
        variant: 'soft-danger',
        visible: permissions.delete,
        onClick: onDelete,
      },
      {
        key: 'history',
        label: 'History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: permissions.auditView,
        onClick: onHistory,
      },
    ],
    [onDelete, onHistory, onView, permissions.auditView, permissions.delete],
  )

  return { columns, actions }
}
