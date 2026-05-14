import { useMemo } from 'react'
import formatDate from '@/utils/formatDate'

export const useMessFoodingDisbursementTableConfig = ({
  can,
  setSelected,
  setDeleteError,
  deleteConfirmModal,
  messFoodingDisbursementModal,
  setModalMode,
  router,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'mess_fooding_location',
        label: 'Location',
        render: (val) => <div className="fw-medium text-dark">{val || 'N/A'}</div>,
      },
      {
        key: 'pay_period_name',
        label: 'Pay Period',
        render: (val) => (
          <div className="fw-medium text-dark cursor-pointer text-underline-hover">
            {val || 'N/A'}
          </div>
        ),
      },
      {
        key: 'date',
        label: 'Date',
        render: (val) => (
          <div className="fw-medium text-dark">
            {formatDate(val) || 'N/A'}
          </div>
        ),
      },
      {
        key: 'amount',
        label: 'Amount',
        render: (val) => (
          <div className="fw-bold text-success">
            {val ? Number(val).toLocaleString(undefined, { minimumFractionDigits: 2 }) : '0.00'}
          </div>
        ),
      },
      {
        key: 'header_status',
        label: 'Status',
        render: (val) => (
          <span
            className={`badge bg-soft-${val === 'Draft' ? 'warning' : val === 'Submitted' ? 'info' : 'success'} text-${val === 'Draft' ? 'warning' : val === 'Submitted' ? 'info' : 'success'} border border-${val === 'Draft' ? 'warning' : val === 'Submitted' ? 'info' : 'success'} rounded-pill px-2 py-1`}
          >
            {val || 'N/A'}
          </span>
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
          router.push(`/mess-fooding/mess-fooding-disbursement/${item.pk}?${params.toString()}`)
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
    [can, deleteConfirmModal, setSelected, setDeleteError, messFoodingDisbursementModal, setModalMode, router],
  )

  return { columns, actions }
}
