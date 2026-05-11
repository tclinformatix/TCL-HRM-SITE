import { useMemo } from 'react'

export const useMessFoodingDebitedTableConfig = ({
  can,
  setSelected,
  setDeleteError,
  deleteConfirmModal,
  messFoodingDebitedModal,
  setModalMode,
  router,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'employee_name',
        label: 'Employee',
        render: (val, item) => (
          <div>
            <div className="fw-medium text-dark">{val || 'N/A'}</div>
            <div className="fs-12 text-muted">{item.employee_id_display}</div>
          </div>
        ),
      },
      {
        key: 'pay_period_name',
        label: 'Pay Period',
        render: (val) => (
          <div className="fw-medium text-dark">
            {val || 'N/A'}
          </div>
        ),
      },
      {
        key: 'date',
        label: 'Date',
        render: (val) => (
          <div className="fw-medium text-dark">
            {val || 'N/A'}
          </div>
        ),
      },
      {
        key: 'amount',
        label: 'Amount',
        render: (val) => (
          <div className="fw-bold text-danger">
            {val ? Number(val).toLocaleString(undefined, { minimumFractionDigits: 2 }) : '0.00'}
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
          const params = new URLSearchParams(window.location.search)
          router.push(`/mess-fooding/mess-fooding-debited/${item.pk}?${params.toString()}`)
        },
      },
      {
        key: 'edit',
        label: 'Edit',
        icon: 'solar:pen-new-square-broken',
        variant: 'soft-primary',
        visible: can.update,
        onClick: (item) => {
          setSelected(item)
          setModalMode('edit')
          messFoodingDebitedModal.show()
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
    [can, deleteConfirmModal, setSelected, setDeleteError, messFoodingDebitedModal, setModalMode, router],
  )

  return { columns, actions }
}
