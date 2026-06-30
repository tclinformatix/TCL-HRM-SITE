import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { truncateText } from '@/utils/text'

export const useAssetSubCategorySignatoryTableConfig = ({
  can,
  onView,
  onDelete,
  onHistory,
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
        variant: 'soft-info',
        visible: true,
        onClick: onView,
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-minimalistic-broken',
        variant: 'soft-danger',
        visible: can.delete,
        onClick: onDelete,
      },
      {
        key: 'history',
        label: 'View History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: can.auditViewModel,
        onClick: onHistory,
      },
    ],
    [can.auditViewModel, can.delete, onView, onDelete, onHistory],
  )

  return { columns, actions }
}
