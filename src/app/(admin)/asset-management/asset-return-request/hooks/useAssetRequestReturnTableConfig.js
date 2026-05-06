import { useMemo } from 'react'

export const useAssetRequestReturnTableConfig = ({ permissions, onDelete, onView, onHistory }) => {
  const columns = useMemo(() => {}, [])

  const actions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View',
        icon: 'solar:eye-broken',
        variant: 'soft-primary',
        onClick: onView,
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-minimalistic-broken',
        variant: 'soft-danger',
        visible: permissions.delete,
        onClick: onDelete,
      },
      {
        key: 'history',
        label: 'History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: permissions.auditView,
        onClick: onHistory,
      },
    ],
    [onDelete, onView, onHistory, permissions],
  )

  return { columns, actions }
}
