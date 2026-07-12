import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'

export const useMessFoodingTableConfig = ({
  can,
  setSelected,
  setDeleteError,
  deleteConfirmModal,
  messFoodingModal,
  recordHistory,
  setModalMode,
  router,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'pk',
        label: 'ID',
        render: (val) => (
          <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal fs-14 font-monospace">
            #{val}
          </Badge>
        ),
      },
      {
        key: 'company_name',
        label: 'Company',
        render: (val) => <div className="entity-name-link fw-medium text-dark">{val || 'N/A'}</div>,
      },
      {
        key: 'location_name',
        label: 'Location',
        render: (val) => <div className="fw-medium text-dark">{val || 'N/A'}</div>,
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
        onClick: (item) => {
          router.push(`/mess-fooding/mess-fooding-config/${item.pk}`)
        },
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-minimalistic-broken',
        variant: 'soft-danger',
        visible: can.delete,
        onClick: (item) => {
          setSelected(item)
          setDeleteError('')
          deleteConfirmModal.show()
        },
      },
    ],
    [can, deleteConfirmModal, setSelected, setDeleteError, router],
  )

  return {
 columns,
actions 
}
}
