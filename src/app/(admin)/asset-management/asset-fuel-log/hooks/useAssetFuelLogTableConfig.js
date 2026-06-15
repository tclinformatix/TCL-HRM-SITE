import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'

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
        underlineOnHover: true,
        render: (value, record) => {
          return (
            <div className="d-flex flex-column gap-1">
              <span className="fw-semibold text-dark">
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
        align: 'center',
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
        align: 'end',
        render: (value, record) => {
          if (value === null || value === undefined || value === '') return '—'
          const formattedQty = new Intl.NumberFormat('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 }).format(value)
          return (
            <span className="font-monospace text-dark">
              {formattedQty} <small className="text-muted fw-normal">{record.unit || ''}</small>
            </span>
          )
        },
      },
      {
        key: 'rate_per_unit',
        label: 'Rate / Unit',
        align: 'end',
        render: (value) => {
          if (value === null || value === undefined || value === '') return '—'
          return (
            <span className="font-monospace text-dark">
              {new Intl.NumberFormat('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 }).format(value)}
            </span>
          )
        },
      },
      {
        key: 'total_cost',
        label: 'Total Cost',
        align: 'end',
        render: (value) => {
          if (value === null || value === undefined || value === '') return '—'
          const formatted = new Intl.NumberFormat('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 }).format(value)
          return <span className="font-monospace text-dark fw-bold font-monospace">{formatted}</span>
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
        variant: 'soft-info',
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
