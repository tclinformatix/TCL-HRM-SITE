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
        width: '400px',
        render: (val) => (
          <div className="fw-medium text-dark text-decoration-none-hover cursor-pointer text-underline-hover">
            {val || 'N/A'}
          </div>
        ),
      },
      {
        key: 'pay_period_name',
        label: 'Pay Period',
        width: '200px',
        render: (val) => (
          <div className="fw-medium text-dark text-decoration-none-hover cursor-pointer text-underline-hover">
            {val || 'N/A'}
          </div>
        ),
      },
      {
        key: 'status',
        label: 'Status',
        width: '150px',
        render: (val) => {
          if (!val) return 'N/A'
          let variant = 'secondary'
          if (val === 'Draft') variant = 'warning'
          else if (val === 'Submitted') variant = 'info'
          else if (val === 'Finalized') variant = 'success'
          
          return (
            <span className={`badge bg-soft-${variant} text-${variant} border border-${variant} rounded-pill px-2 py-1`}>
              {val}
            </span>
          )
        },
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
        visible: (item) => can.delete && item.status !== 'Finalized',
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
