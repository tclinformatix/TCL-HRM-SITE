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
        key: 'asset_code',
        label: 'Asset Code',
        render: (value) => (
          <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal fs-14 font-monospace">
            {value ?? '—'}
          </Badge>
        ),
      },
      {
        key: 'asset',
        label: 'Asset Name',
        render: (value) => {
          const assetObj = assetMap.get(value)
          return (
            <span className="entity-name-link fw-semibold cursor-pointer">
              {assetObj?.name || '—'}
            </span>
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
      {
        key: 'source_note',
        label: 'Source Note',
        render: (value) => <span className="text-muted text-wrap">{truncateText(value || '—', 50)}</span>,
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
