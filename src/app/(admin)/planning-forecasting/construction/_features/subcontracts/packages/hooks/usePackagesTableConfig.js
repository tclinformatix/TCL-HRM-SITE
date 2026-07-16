import { useMemo } from 'react'
import { formatAmount } from '@/utils/numberFormatter'
import StatusBadge from '@/components/ui/StatusBadge'

const n = (v) => Number(v) || 0

export const usePackagesTableConfig = ({
  onDelete,
  onHistory,
  onView,
  loadingViewId,
  optionMaps = {},
}) => {
  const columns = useMemo(() => [
    {
      key: 'package_no',
      label: 'Package No',
      underlineOnHover: true,
      whiteSpace: 'normal',
      render: (v) => <span className="fw-semibold font-monospace fs-13 text-primary">{v || '—'}</span>,
    },
    {
      key: 'title',
      label: 'Title',
      whiteSpace: 'normal',
      render: (v) => v || '—',
    },
    {
      key: 'project_code',
      label: 'Project Code',
      whiteSpace: 'normal',
      render: (v) => <span className="font-monospace fs-13">{v || '—'}</span>,
    },
    {
      key: 'execution_mode_display',
      label: 'Execution Mode',
      render: (v, r) => optionMaps.execution_mode?.[r.execution_mode] || v || r.execution_mode || '—',
    },
    {
      key: 'package_value',
      label: 'Value',
      align: 'end',
      render: (v) => <span className="font-monospace fw-semibold">{formatAmount(n(v))}</span>,
    },
    {
      key: 'is_back_to_back',
      label: 'Back to Back',
      align: 'center',
      render: (v) => (v ? <span className="text-info fw-semibold">Yes</span> : <span className="text-muted">No</span>),
    },
    {
      key: 'status',
      label: 'Status',
      align: 'center',
      render: (v, r) => <StatusBadge value={v} status_display={optionMaps.status?.[v] || r.status_display} />,
    },
  ], [optionMaps])

  const actions = useMemo(() => [
    {
      key: 'view',
      onClick: onView,
      loading: (row) => row.id === loadingViewId,
    },
    {
      key: 'delete',
      visibleWhen: (row) => row.status === 'draft',
      onClick: onDelete,
    },
    {
      key: 'history',
      onClick: onHistory,
    },
  ], [onDelete, onHistory, onView, loadingViewId])

  return {
    columns,
    actions,
  }
}

export default usePackagesTableConfig
