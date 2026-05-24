import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { truncateText } from '@/utils/text'

export const useAssetMeterReadingTableConfig = ({
  can,
  assets = [],
  router,
  company = '',
  setDeleteError,
  setShowDeleteModal,
  setSelectedReading,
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
          return (
            <div className="d-flex flex-column gap-1">
              <span
                className="entity-name-link fw-semibold cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation()
                  router.push(`/asset-management/asset-meter-reading/${record.id}?company=${company}`)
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
        key: 'meter_type',
        label: 'Meter Type',
        render: (value) => {
          if (!value) return '—'
          return String(value)
            .replace(/_/g, ' ')
            .toLowerCase()
            .replace(/\b\w/g, (char) => char.toUpperCase())
        },
      },
      {
        key: 'reading_value',
        label: 'Reading Value',
        render: (value) => {
          if (value === null || value === undefined || value === '') return '—'
          return new Intl.NumberFormat('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 }).format(value)
        },
      },
      {
        key: 'reading_at',
        label: 'Reading At',
        render: (value) => {
          if (!value) return '—'
          const date = new Date(value)
          return (
            <div className="d-flex flex-column">
              <span className="text-dark">{date.toLocaleDateString('en-GB')}</span>
              <small className="text-muted">{date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</small>
            </div>
          )
        },
      },
    ],
    [assetMap],
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View',
        icon: 'solar:eye-broken',
        variant: 'soft-primary',
        visible: true, // visible to everyone who can view the module
        onClick: (reading) => {
          router.push(`/asset-management/asset-meter-reading/${reading.id}?company=${company}`)
        },
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-minimalistic-broken',
        variant: 'soft-danger',
        visible: (reading) => can.delete && reading?.can_delete === true,
        onClick: (reading) => {
          setSelectedReading(reading)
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
        onClick: (reading) => {
          setSelectedReading(reading)
          recordHistory.show()
        },
      },
    ],
    [can.auditView, can.delete, router, company, setSelectedReading, setDeleteError, setShowDeleteModal, recordHistory],
  )

  return { columns, actions }
}
