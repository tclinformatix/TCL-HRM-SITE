import { useMemo } from 'react'

export const useUomTableConfig = ({ can, onView, onDelete, onHistory }) => {
  const columns = useMemo(
    () => [
      {
        key: 'name',
        label: 'UOM Name',
        underlineOnHover: true,
        width: 180,
        render: (value) => (
          <div className="text-wrap fw-semibold text-dark" style={{ whiteSpace: 'normal', minWidth: '180px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'symbol',
        label: 'Symbol',
        width: 120,
        render: (value) => (
          <div className="text-wrap text-muted" style={{ whiteSpace: 'normal', minWidth: '120px' }}>
            {value || '—'}
          </div>
        ),
      },
      // {
      //   key: 'company_name',
      //   label: 'Company',
      //   width: 200,
      //   render: (value) => (
      //     <div className="text-wrap text-muted" style={{ whiteSpace: 'normal', minWidth: '200px' }}>
      //       {value || '—'}
      //     </div>
      //   ),
      // },
    ],
    [],
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View',
        icon: 'solar:eye-broken',
        variant: 'soft-info',
        onClick: onView,
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'soft-danger',
        visible: () => can.delete,
        onClick: onDelete,
      },
      {
        key: 'history',
        label: 'View History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: () => can.auditView,
        onClick: onHistory,
      },
    ],
    [can.delete, can.auditView, onView, onDelete, onHistory],
  )

  return { columns, actions, searchPlaceholder: 'search by name, symbol...' }
}
