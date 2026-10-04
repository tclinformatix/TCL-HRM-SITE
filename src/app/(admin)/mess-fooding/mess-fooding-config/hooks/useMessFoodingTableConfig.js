import { useMemo } from 'react'

export const useMessFoodingTableConfig = ({
  can = {},
  onEdit,
  onDelete,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'company_name',
        label: 'Company',
        render: (val) => <span className="fw-medium text-dark">{val || 'N/A'}</span>,
      },
      {
        key: 'location_name',
        label: 'Location',
        render: (val) => <span className="fw-medium text-dark">{val || 'N/A'}</span>,
      },
    ],
    [],
  )

  const actions = useMemo(
    () => [
      {
        key: 'edit',
        label: 'Edit',
        icon: 'solar:pen-2-broken',
        variant: 'soft-primary',
        visible: Boolean(can?.update),
        isNavigation: false,
        onClick: onEdit,
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-minimalistic-broken',
        variant: 'soft-danger',
        visible: Boolean(can?.delete),
        isNavigation: false,
        onClick: onDelete,
      },
    ],
    [can?.update, can?.delete, onEdit, onDelete],
  )

  return { columns, actions }
}
