import { useMemo } from 'react'
import { formatAmount } from '@/utils/numberFormatter'
import StatusBadge from '@/components/ui/StatusBadge'
import formatDate from '@/utils/formatDate'

const n = (v) => Number(v) || 0

export const useWorkOrdersTableConfig = ({
  onEdit,
  onDelete,
  onHistory,
  onView,
  onIssue,
  loadingViewId,
  optionMaps = {},
  can,
}) => {
  const columns = useMemo(() => [
    {
      key: 'wo_no',
      label: 'WO No',
      underlineOnHover: true,
      whiteSpace: 'normal',
      render: (v) => <span className="fw-semibold font-monospace fs-13 text-primary">{v || '—'}</span>,
    },
    {
      key: 'issued_to_type',
      label: 'Issued To',
      render: (v) => {
        const val = optionMaps.issued_to_type?.[v] || v || ''
        return <span className="text-capitalize">{val.replace(/_/g, ' ')}</span>
      },
    },
    {
      key: 'value',
      label: 'Value',
      align: 'end',
      render: (v) => <span className="font-monospace fw-semibold">{formatAmount(n(v))}</span>,
    },
    {
      key: 'start_date',
      label: 'Start Date',
      render: (v) => (v ? formatDate(v) : '—'),
    },
    {
      key: 'due_date',
      label: 'Due Date',
      render: (v) => (v ? formatDate(v) : '—'),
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
      key: 'edit',
      visibleWhen: (row) => row.can_edit && can.update,
      onClick: onEdit,
    },
    {
      key: 'issue',
      label: 'Issue',
      icon: 'solar:plain-broken',
      variant: 'soft-success',
      visibleWhen: (row) => row.status === 'draft' && can.update,
      onClick: onIssue,
    },
    {
      key: 'delete',
      visibleWhen: (row) => row.status === 'draft' && can.delete,
      onClick: onDelete,
    },
    {
      key: 'history',
      onClick: onHistory,
      visibleWhen: () => can.auditView,
    },
  ], [onEdit, onDelete, onHistory, onView, onIssue, loadingViewId, can])

  return {
    columns,
    actions,
  }
}

export default useWorkOrdersTableConfig
