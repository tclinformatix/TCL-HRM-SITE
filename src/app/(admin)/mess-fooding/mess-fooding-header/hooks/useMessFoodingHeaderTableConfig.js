import { useMemo } from 'react'

export const useMessFoodingHeaderTableConfig = ({
  can,
  setSelected,
  setDeleteError,
  deleteConfirmModal,
  messFoodingHeaderModal,
  setModalMode,
  router,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'mess_fooding_location',
        label: 'Location',
        render: (val) => (
          <div className="fw-medium text-dark text-decoration-none-hover cursor-pointer text-underline-hover">
            {val || 'N/A'}
          </div>
        ),
      },
      {
        key: 'pay_period_name',
        label: 'Pay Period',
        render: (val) => (
          <div className="fw-medium text-dark text-decoration-none-hover cursor-pointer text-underline-hover">
            {val || 'N/A'}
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
        label: 'View Details',
        icon: 'solar:eye-broken',
        variant: 'soft-info',
        visible: true,
        onClick: (item) => {
          router.push(`/mess-fooding/mess-fooding-header/${item.pk}`)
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
    [can, deleteConfirmModal, setSelected, setDeleteError, messFoodingHeaderModal, setModalMode, router],
  )

  return { columns, actions }
}
