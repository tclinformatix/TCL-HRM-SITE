import { useMemo } from 'react'

export const useItemSubCategoryTableConfig = ({ can, onView, onDelete, onHistory }) => {
  const columns = useMemo(
    () => [
      {
        key: 'name',
        label: 'Subcategory Name',
        underlineOnHover: true,
        width: 180,
        render: (value) => (
          <div className="text-wrap fw-semibold text-dark fs-13" style={{ whiteSpace: 'normal', minWidth: '180px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'category_name',
        label: 'Category',
        width: 180,
        render: (value, record) => (
          <div className="text-wrap" style={{ whiteSpace: 'normal', minWidth: '180px' }}>
            <div className="fw-semibold text-dark font-monospace fs-13">{record.category_code || '—'}</div>
            <div className="text-muted fs-12">{value || '—'}</div>
          </div>
        ),
      },
      {
        key: 'company_name',
        label: 'Company',
        width: 200,
        render: (value) => (
          <div className="text-wrap fs-12 text-muted" style={{ whiteSpace: 'normal', minWidth: '200px' }}>
            {value || '—'}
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

  return { columns, actions }
}
