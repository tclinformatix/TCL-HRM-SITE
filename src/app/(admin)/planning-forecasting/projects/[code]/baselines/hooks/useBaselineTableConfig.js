import { useMemo } from 'react'
import {
  defineColumn,
  makeDateColumn,
  makeTextColumn,
} from '@/core'

export const useBaselineTableConfig = ({ onView, onHistory }) => {
  const columns = useMemo(() => [
    defineColumn({
      key: 'version_no',
      label: 'Version',
      width: 100,
      underlineOnHover: true,
      render: (val) => <span className="fw-semibold text-dark">v{val}</span>,
    }),
    makeTextColumn({
      key: 'title',
      label: 'Title',
      whiteSpace: 'normal',
    }),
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
    defineColumn({
      key: 'is_current',
      label: 'Active Status',
      align: 'center',
      width: 150,
    }),
    defineColumn({
      key: 'status',
      label: 'Approval Status',
      align: 'center',
      width: 150,
    }),
    makeDateColumn({
      key: 'created_at',
      label: 'Created At',
      width: 180,
    }),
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

  return { columns, actions }
}

export default useBaselineTableConfig
