import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { truncateText } from '@/utils/text'

export const useAssetMaintenancePlanTableConfig = ({
  can,
  assets = [],
  router,
  company = '',
  setDeleteError,
  setShowDeleteModal,
  setSelectedPlan,
  recordHistory,
  onEdit,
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
        render: (value, record) => {
          const assetObj = assetMap.get(value)
          return (
            <span
              className="entity-name-link fw-semibold cursor-pointer text-primary"
              onClick={(e) => {
                e.stopPropagation()
                router.push(`/asset-management/asset-maintenance-plan/${record.id}?company=${company}`)
              }}>
              {assetObj?.name || '—'}
            </span>
          )
        },
      },
      {
        key: 'name',
        label: 'Plan Name',
        render: (value) => truncateText(value, 30),
      },
      {
        key: 'interval_days',
        label: 'Interval (Days)',
        render: (value) => (value !== null && value !== undefined ? `${value} days` : '—'),
      },
      {
        key: 'interval_hours',
        label: 'Interval (Hours)',
        render: (value) => (value !== null && value !== undefined ? `${value} hrs` : '—'),
      },
      {
        key: 'next_due_date',
        label: 'Next Due Date',
        render: (value) => {
          if (!value) return '—'
          const date = new Date(value)
          return date.toLocaleDateString('en-GB')
        },
      },
      {
        key: 'next_due_hours',
        label: 'Next Due Hours',
        render: (value) => {
          if (value === null || value === undefined || value === '') return '—'
          return `${new Intl.NumberFormat('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 }).format(value)} hrs`
        },
      },
      {
        key: 'active',
        label: 'Status',
        render: (value) => (
          <Badge bg={value ? 'success' : 'danger'} className={`bg-opacity-10 text-${value ? 'success' : 'danger'} fw-semibold`}>
            {value ? 'Active' : 'Inactive'}
          </Badge>
        ),
      },
    ],
    [assetMap, router, company],
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View Details',
        icon: 'solar:eye-broken',
        variant: 'soft-primary',
        visible: true,
        onClick: (plan) => {
          router.push(`/asset-management/asset-maintenance-plan/${plan.id}?company=${company}`)
        },
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-minimalistic-broken',
        variant: 'soft-danger',
        visible: can.delete,
        onClick: (plan) => {
          setSelectedPlan(plan)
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
        onClick: (plan) => {
          setSelectedPlan(plan)
          recordHistory.show()
        },
      },
    ],
    [can.auditView, can.delete, router, company, setSelectedPlan, setDeleteError, setShowDeleteModal, recordHistory],
  )

  return { columns, actions }
}
