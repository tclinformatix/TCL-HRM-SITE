import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import formatDate from '@/utils/formatDate'

export const useBaselineTableConfig = ({ onView, onHistory, can = {} }) => {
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
      render: (val) => val ? (
        <Badge bg="success-subtle" className="text-success border border-success-subtle py-1.5 px-2">
          Active
        </Badge>
      ) : (
        <Badge bg="secondary-subtle" className="text-secondary border border-secondary-subtle py-1.5 px-2">
          Inactive
        </Badge>
      ),
    },
    {
      key: 'status',
      label: 'Approval Status',
      align: 'center',
      width: 150,
      render: (val) => (
        <Badge bg="light" className="text-capitalize border text-dark">
          {val}
        </Badge>
      ),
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
      title: 'View Details',
      icon: 'solar:eye-broken',
      variant: 'soft-primary',
      onClick: onView,
    },
    {
      key: 'history',
      title: 'Audit History',
      icon: 'solar:history-broken',
      variant: 'soft-secondary',
      onClick: onHistory,
      hidden: !can.auditView,
    },
  ], [onView, onHistory, can.auditView])

  return { columns, actions }
}

export default useBaselineTableConfig
