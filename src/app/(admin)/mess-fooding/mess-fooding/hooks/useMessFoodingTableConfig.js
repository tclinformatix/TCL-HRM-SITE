import { useMemo } from 'react'

export const useMessFoodingTableConfig = ({
  can,
  setSelected,
  setDeleteError,
  deleteConfirmModal,
  messFoodingModal,
  setModalMode,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'pk',
        label: 'ID',
        render: (val) => <span className="fw-semibold text-primary">#{val}</span>,
      },
      {
        key: 'company_name',
        label: 'Company',
        render: (val) => <div className="fw-medium text-dark">{val || 'N/A'}</div>,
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
        key: 'edit',
        label: 'Edit',
        icon: 'solar:pen-new-square-broken',
        variant: 'soft-primary',
        visible: can.update,
        onClick: (item) => {
          setSelected(item)
          setModalMode('edit')
          messFoodingModal.show()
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
    [can, deleteConfirmModal, messFoodingModal, setSelected, setDeleteError, setModalMode],
  )

  return { columns, actions }
}
