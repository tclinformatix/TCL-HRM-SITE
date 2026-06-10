import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { truncateText } from '@/utils/text'

export const useAssetSubCategoryTableConfig = ({
  categoryMap,
  company,
  router,
  can,
  setSelected,
  setDeleteError,
  deleteModal,
  recordHistory,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'code_prefix',
        label: 'Code',
        render: (val) => (
          <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal fs-14 font-monospace">
            {val ?? '-'}
          </Badge>
        ),
      },
      {
        key: 'name',
        label: 'Name',
        underlineOnHover: true,
        render: (value) => <span className="fw-medium text-dark">{truncateText(value, 25)}</span>,
      },
      {
        key: 'category_name',
        label: 'Category',
        render: (value, row) => (
          <span>{truncateText(row?.category_name || categoryMap[row.category] || categoryMap[value] || `#${row.category || value || ''}`, 20)}</span>
        ),
      },
      {
        key: 'asset_count',
        label: 'Assets Count',
        render: (val, row) => {
          const count = Number(val ?? 0)
          const isClickable = count > 0

          return (
            <span
              className={isClickable ? 'text-primary fw-medium' : 'text-dark fw-medium'}
              style={isClickable ? { cursor: 'pointer', textDecoration: 'underline' } : { cursor: 'default' }}
              onClick={(e) => {
                if (!isClickable) return
                e.stopPropagation()
                const catId = row.category || row.category_id || ''
                router.push(`/asset-management/asset?page=1&page_size=20&company=${company}&category_id=${catId}&sub_category_id=${row.id}`)
              }}>
              {count}
            </span>
          )
        },
      },
    ],
    [categoryMap, company, router],
  )

  const actions = useMemo(
    () => [
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-minimalistic-broken',
        variant: 'soft-danger',
        visible: can.delete,
        onClick: (item) => {
          setSelected(item)
          setDeleteError('')
          deleteModal.show()
        },
      },
      {
        key: 'history',
        label: 'View History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: can.auditView,
        onClick: (item) => {
          setSelected(item)
          recordHistory.show()
        },
      },
    ],
    [can, deleteModal, recordHistory, setSelected, setDeleteError],
  )

  return { columns, actions }
}
