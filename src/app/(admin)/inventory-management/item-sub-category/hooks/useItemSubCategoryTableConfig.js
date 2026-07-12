import { useMemo } from 'react'

export const useItemSubCategoryTableConfig = ({ onView, onDelete, onHistory }) => {
  const columns = useMemo(
    () => [
      {
        key: 'code',
        label: 'Sub Category Code',
        width: 150,
        copyable: true,
        render: (value, record) => (
          <div className="text-secondary text-wrap fw-semibold font-monospace" style={{
 whiteSpace: 'normal',
minWidth: '120px' 
}}>
            {record.code || '—'}
          </div>
        ),
      },
      {
        key: 'name',
        label: 'Subcategory Name',
        underlineOnHover: true,
        width: 180,
        render: (value) => (
          <div className="text-wrap fw-semibold text-dark" style={{
 whiteSpace: 'normal',
minWidth: '180px' 
}}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'category_name',
        label: 'Category Name',
        width: 180,
        render: (value) => (
          <div className="text-wrap text-muted" style={{
 whiteSpace: 'normal',
minWidth: '180px' 
}}>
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
        onClick: onView,
      },
      {
        key: 'delete',
        visibleWhen: (record) => record?.is_active,
        onClick: onDelete,
      },
      {
        key: 'history',
        onClick: onHistory,
      },
    ],
    [onView, onDelete, onHistory],
  )

  return {
 columns,
actions,
searchPlaceholder: 'search by subcategory name, code...' 
}
}
