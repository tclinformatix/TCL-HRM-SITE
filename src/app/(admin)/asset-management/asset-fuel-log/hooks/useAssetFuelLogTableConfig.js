import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { truncateText } from '@/utils/text'

export const useAssetFuelLogTableConfig = ({
  can,
  assets = [],
  fuelTypes = {},
  router,
  company = '',
  setDeleteError,
  setShowDeleteModal,
  setSelectedLog,
  recordHistory,
}) => {
  const assetMap = useMemo(() => {
    const map = new Map()
    assets.forEach((asset) => {
      map.set(asset.id, asset)
    })
    return map
  }, [assets])

  const columns = useMemo(
    () => [
      {
        key: 'asset',
        label: 'Asset Details',
        render: (value, record) => {
          const assetObj = assetMap.get(value)
          return (
            <div className="d-flex flex-column gap-1">
              <span
                className="entity-name-link fw-semibold cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation()
                  router.push(`/asset-management/asset-fuel-log/${record.id}?company=${company}`)
                }}>
                {record.asset_name || '—'}
              </span>
              <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal fs-14 font-monospace align-self-start">
                {record.asset_code ?? '—'}
              </Badge>
            </div>
          )
        },
      },
      {
        key: 'fuel_date',
        label: 'Fuel Date',
        render: (value) => {
          if (!value) return '—'
          const date = new Date(value)
          return date.toLocaleDateString('en-GB')
        },
      },
      {
        key: 'fuel_type',
        label: 'Fuel Type',
        render: (value) => {
          if (!value) return '—'
          return (
            fuelTypes[value] ||
            String(value)
              .replace(/_/g, ' ')
              .toLowerCase()
              .replace(/\b\w/g, (char) => char.toUpperCase())
          )
        },
      },
      {
        key: 'quantity',
        label: 'Quantity',
        render: (value, record) => {
          if (value === null || value === undefined || value === '') return '—'
          const formattedQty = new Intl.NumberFormat('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 }).format(value)
          return (
            <span>
              {formattedQty} <small className="text-muted fw-normal">{record.unit || ''}</small>
            </span>
          )
        },
      },
      {
        key: 'rate_per_unit',
        label: 'Rate / Unit',
        render: (value) => {
          if (value === null || value === undefined || value === '') return '—'
          return new Intl.NumberFormat('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 }).format(value)
        },
      },
      {
        key: 'total_cost',
        label: 'Total Cost',
        render: (value) => {
          if (value === null || value === undefined || value === '') return '—'
          const formatted = new Intl.NumberFormat('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 }).format(value)
          return <span className="text-primary fw-bold font-monospace">{formatted}</span>
        },
      },
      {
        key: 'slip_no',
        label: 'Slip No',
        render: (value) => value || '—',
      },
    ],
    [assetMap, fuelTypes, router, company],
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View',
        icon: 'solar:eye-broken',
        variant: 'soft-primary',
        visible: true,
        onClick: (log) => {
          router.push(`/asset-management/asset-fuel-log/${log.id}?company=${company}`)
        },
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-minimalistic-broken',
        variant: 'soft-danger',
        visible: (log) => can.delete && log?.can_delete === true,
        onClick: (log) => {
          setSelectedLog(log)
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
        onClick: (log) => {
          setSelectedLog(log)
          recordHistory.show()
        },
      },
    ],
    [can.auditView, can.delete, router, company, setSelectedLog, setDeleteError, setShowDeleteModal, recordHistory],
  )

  return { columns, actions }
}
