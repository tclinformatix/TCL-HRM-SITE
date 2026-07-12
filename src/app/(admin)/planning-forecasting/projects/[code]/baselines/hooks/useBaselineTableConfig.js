import { useMemo } from 'react'
import formatDate from '@/utils/formatDate'

export const useBaselineTableConfig = ({ onView, onHistory }) => {
  const columns = useMemo(() => [
    {
      key: 'version_no',
      label: 'Version',
      width: 100,
      underlineOnHover: true,
      render: (val) => <span className="fw-semibold text-dark">v{val}</span>,
    },
    {
      key: 'title',
      label: 'Title',
      whiteSpace: 'normal',
      render: (val) => <span className="text-dark">{val || '—'}</span>,
    },
    // {
    //   key: 'scope_item_count',
    //   label: 'Scope Items',
    //   align: 'center',
    //   width: 120,
    //   render: (val) => <span className="font-monospace fs-13 text-dark">{val ?? 0}</span>,
    // },
    // {
    //   key: 'deliverable_count',
    //   label: 'Deliverables',
    //   align: 'center',
    //   width: 120,
    //   render: (val) => <span className="font-monospace fs-13 text-dark">{val ?? 0}</span>,
    // },
    {
      key: 'is_current',
      label: 'Active Status',
      align: 'center',
      width: 150,
    },
    {
      key: 'status',
      label: 'Approval Status',
      align: 'center',
      width: 150,
    },
    {
      key: 'created_at',
      label: 'Created At',
      width: 180,
      render: (val) => <span className="text-muted small">{formatDate(val)}</span>,
    },
  ], [])

  const actions = useMemo(() => [
    {
      key: 'view',
      onClick: onView,
    },
    {
      key: 'history',
      onClick: onHistory,
    },
  ], [onView, onHistory])

  return {
 columns,
actions 
}
}

export default useBaselineTableConfig
