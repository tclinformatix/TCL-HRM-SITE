import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { getRecordId } from '@/utils/data'
import { truncateText } from '@/utils/text'

export const useAssetSubCategorySignatoryTableConfig = ({
  router,
  searchParams,
  can,
  setSelectedRow,
  setDeleteError,
  deleteModal,
  recordHistory,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'level_number',
        label: 'Level',
        align: 'center',
        render: (value) => (
          <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal fs-14">
            {value}
          </Badge>
        ),
      },
      {
        key: 'name',
        label: 'Layer Name',
        underlineOnHover: true,
        render: (value) => <span className="fw-medium text-dark">{truncateText(value, 25)}</span>,
      },
      {
        key: 'signatory_count',
        label: 'Signatories',
        align: 'center',
        render: (value) => (
          <Badge bg="light" className="text-dark border border-light-subtle rounded-pill font-monospace fs-12 px-2.5 py-1">
            {value}
          </Badge>
        ),
      },
      {
        key: 'category_name',
        label: 'Category',
        render: (value) => <span>{truncateText(value, 20)}</span>,
      },
      {
        key: 'sub_category_name',
        label: 'Sub Category',
        render: (value) => <span>{truncateText(value, 20)}</span>,
      },
    ],
    [],
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View Details',
        icon: 'solar:eye-broken',
        variant: 'soft-primary',
        visible: true,
        onClick: (row) => {
          const id = getRecordId(row)
          if (!id) return
          const params = searchParams.toString()
          router.push(
            params ? `/asset-management/asset-subcategory-signatory/${id}?${params}` : `/asset-management/asset-subcategory-signatory/${id}`,
          )
        },
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-minimalistic-broken',
        variant: 'soft-danger',
        visible: can.delete,
        onClick: (row) => {
          setSelectedRow(row)
          setDeleteError('')
          deleteModal.show()
        },
      },
      {
        key: 'history',
        label: 'View History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: can.auditViewModel,
        onClick: () => {
          recordHistory.show()
        },
      },
    ],
    [can.auditViewModel, can.delete, deleteModal, recordHistory, router, searchParams, setSelectedRow, setDeleteError],
  )

  return { columns, actions }
}
