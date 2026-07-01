
import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { truncateText } from '@/utils/text'
import { useRouter } from 'next/navigation'

export const useAssetTableConfig = ({
  can,
  setSelectedAsset,
  setDeleteError,
  setShowDeleteModal,
  recordHistory,
  router,
  company=''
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
        underlineOnHover: true,
        render: (value) => <span className="fw-medium text-dark">{truncateText(value, 25)}</span>,
      },
      {
        key: 'category_name',
        label: 'Category',
        render: (value, row) => (
          <div className="d-flex flex-column">
            <span className="text-dark fw-medium">{truncateText(value, 20)}</span>
            <small className="text-muted">{truncateText(row.sub_category_name || row.sub_category || '—', 15)}</small>
          </div>
        ),
      },
      {
        key: 'custodian',
        label: 'Custodian',
        render: (value, row) => truncateText(row.custodian_name || value, 12),
      },
      {
        key: 'current_location',
        label: 'Location',
        render: (value, row) => truncateText(row.current_location_name || value, 12),
      },
      {
        key: 'purchase_date',
        label: 'Purchase Date',
        align: 'center',
        render: (value) => (value ? new Date(value).toLocaleDateString('en-GB') : '—'),
      },
      {
        key: 'purchase_cost',
        label: 'Cost',
        align: 'end',
        render: (value) => {
          if (value === null || value === undefined || value === '') return '—'
          return (
            <span className="font-monospace text-dark">
              {new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)}
            </span>
          )
        },
      },
      {
        key: 'status',
        label: 'Status',
        align: 'center',
        render: (value) => {
          if (!value) return '—'
          const formatted = String(value)
            .replace(/_/g, ' ')
            .toLowerCase()
            .replace(/\b\w/g, (char) => char.toUpperCase())

          let bg = 'primary'
          const valUpper = value.toUpperCase()
          if (valUpper === 'ACTIVE' || valUpper === 'AVAILABLE') bg = 'success'
          else if (valUpper === 'INACTIVE' || valUpper === 'DISPOSED') bg = 'danger'
          else if (valUpper === 'MAINTENANCE' || valUpper === 'REPAIR') bg = 'warning'

          return (
            <Badge bg={bg} className="text-capitalize fw-semibold">
              {formatted}
            </Badge>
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
        label: 'View',
        icon: 'solar:eye-broken',
        variant: 'soft-info',
        visible: true,
        onClick: (asset) => router.push(`/asset-management/asset/${asset.id}?company=${company}`)
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-minimalistic-broken',
        variant: 'soft-danger',
        visible: (asset) => can.delete && asset.can_delete,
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
