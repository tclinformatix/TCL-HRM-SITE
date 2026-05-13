import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'

const truncate = (value, len = 20) => {
  if (!value) return '—'
  const str = String(value)
  return str.length > len ? str.substring(0, len) + '...' : str
}

export const useAssetTableConfig = ({
  can,
  setSelectedAsset,
  setDeleteError,
  setShowDeleteModal,
  recordHistory,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'asset_code',
        label: 'Code',
        render: (value) => (
          <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal fs-14 font-monospace">
            {value ?? '—'}
          </Badge>
        ),
      },
      {
        key: 'name',
        label: 'Name',
        render: (value) => <span className="entity-name-link fw-medium text-dark">{truncate(value, 25)}</span>,
      },
      {
        key: 'category_name',
        label: 'Category',
        render: (value) => truncate(value, 15),
      },
      {
        key: 'sub_category_name',
        label: 'Sub Category',
        render: (value) => truncate(value, 15),
      },
      {
        key: 'status',
        label: 'Status',
        render: (value) => {
          if (!value) return '—'
          return String(value)
            .replace(/_/g, ' ')
            .toLowerCase()
            .replace(/\b\w/g, (char) => char.toUpperCase())
        },
      },
      {
        key: 'custodian',
        label: 'Custodian',
        render: (value, row) => truncate(row.custodian_name || value, 12),
      },
      {
        key: 'current_location',
        label: 'Location',
        render: (value, row) => truncate(row.current_location_name || value, 12),
      },
      {
        key: 'purchase_date',
        label: 'Purchase Date',
        render: (value) => (value ? new Date(value).toLocaleDateString('en-GB') : '—'),
      },
      {
        key: 'purchase_cost',
        label: 'Cost',
        render: (value) => {
          if (value === null || value === undefined || value === '') return '—'
          return new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)
        },
      },
    ],
    [],
  )

  const actions = useMemo(
    () => [
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-minimalistic-broken',
        variant: 'soft-danger',
        visible: can.delete,
        onClick: (asset) => {
          setSelectedAsset(asset)
          setDeleteError('')
          setShowDeleteModal(true)
        },
      },
      {
        key: 'history',
        label: 'View History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: can.auditView,
        onClick: (asset) => {
          setSelectedAsset(asset)
          recordHistory.show()
        },
      },
    ],
    [can.auditView, can.delete, recordHistory, setSelectedAsset, setDeleteError, setShowDeleteModal],
  )

  return { columns, actions }
}
