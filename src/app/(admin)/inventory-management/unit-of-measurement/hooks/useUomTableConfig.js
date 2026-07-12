import { useMemo } from 'react'

export const useUomTableConfig = ({ onView, onDelete, onHistory }) => {
  const columns = useMemo(
    () => [
      {
        key: 'name',
        label: 'UOM Name',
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
        key: 'symbol',
        label: 'Symbol',
        width: 120,
        render: (value) => (
          <div className="text-wrap text-muted" style={{
 whiteSpace: 'normal',
minWidth: '120px' 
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
searchPlaceholder: 'search by name, symbol...' 
}
}
