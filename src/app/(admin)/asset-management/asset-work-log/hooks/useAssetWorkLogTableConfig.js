import { truncateText } from '@/utils/text'
import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'

export const useAssetWorkLogTableConfig = ({
  can,
  assets = [],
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
                  router.push(`/asset-management/asset-work-log/${record.id}?company=${company}`)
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
        key: 'work_date',
        label: 'Work Date',
        render: (value) => {
          if (!value) return '—'
          const date = new Date(value)
          return date.toLocaleDateString('en-GB')
        },
      },
      {
        key: 'start_time',
        label: 'Start Time',
        render: (value) => value || '—',
      },
      {
        key: 'end_time',
        label: 'End Time',
        render: (value) => value || '—',
      },
      {
        key: 'run_hours',
        label: 'Run Hours',
        render: (value) => {
          if (value === null || value === undefined || value === '') return '—'
          const formatted = new Intl.NumberFormat('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 }).format(value)
          return <span className="text-primary fw-bold font-monospace">{formatted}</span>
        },
      },
      {
        key: 'project_name',
        label: 'Project',
        render: (value) => truncateText(value || '—', 10),
      },
      {
        key: 'operator_name',
        label: 'Operator',
        render: (value) => truncateText(value || '—', 10),
      },
      {
        key: 'cost_center_name',
        label: 'Cost Center',
        render: (value) => truncateText(value || '—', 15),
      },
    ],
    [assetMap, router, company],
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
          router.push(`/asset-management/asset-work-log/${log.id}?company=${company}`)
        },
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-minimalistic-broken',
        variant: 'soft-danger',
        visible: (log) => can.delete,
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
