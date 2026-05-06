import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useMemo } from 'react'

export const useAssetReturnRequestTableConfig = ({
  router,
  company,
  can,
  setSelected,
  setDeleteError,
  deleteConfirmModal,
  recordHistoryModal,
}) => {
  const columns = useMemo(
    () => [
      {
        header: 'Asset Name',
        accessorKey: 'asset_name',
      },
      {
        header: 'Employee',
        accessorKey: 'employee_name',
      },
      {
        header: 'Return Date',
        accessorKey: 'return_date',
      },
      {
        header: 'Status',
        accessorKey: 'status_name',
        cell: ({ row }) => (
          <span className={`badge bg-${row.original.status_color}-subtle text-${row.original.status_color}`}>
            {row.original.status_name}
          </span>
        ),
      },
    ],
    [],
  )

  const actions = useMemo(
    () => [
      {
        icon: 'solar:eye-broken',
        variant: 'soft-info',
        tooltip: 'View Details',
        onClick: (row) => router.push(`/asset-management/asset-return-request/${row.id}${company ? `?company=${company}` : ''}`),
      },
      {
        icon: 'solar:trash-bin-trash-broken',
        variant: 'soft-danger',
        tooltip: 'Delete Request',
        show: can.delete,
        onClick: (row) => {
          setSelected(row)
          setDeleteError('')
          deleteConfirmModal.show()
        },
      },
      {
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        tooltip: 'View History',
        show: can.auditView,
        onClick: (row) => {
          setSelected(row)
          recordHistoryModal.show()
        },
      },
    ],
    [can.delete, can.auditView, company, deleteConfirmModal, recordHistoryModal, router, setDeleteError, setSelected],
  )

  return { columns, actions }
}
