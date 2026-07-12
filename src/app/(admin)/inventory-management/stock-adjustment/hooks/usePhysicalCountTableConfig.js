'use client'

import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'

export const usePhysicalCountTableConfig = ({ can, onView, onHistory, onDelete }) => {
  const columns = useMemo(() => [
    {
      key: 'count_no',
      label: 'Count No',
      underlineOnHover: true,
      width: 160,
      copyable: true,
      render: (value) => (
        <div className="text-wrap text-secondary font-monospace" style={{ whiteSpace: 'normal', minWidth: '160px' }}>
          {value || '—'}
        </div>
      ),
    },
    {
      key: 'warehouse_name',
      label: 'Warehouse',
      width: 200,
      render: (value) => (
        <div className="text-wrap text-dark" style={{ whiteSpace: 'normal', minWidth: '180px' }}>
          {value || '—'}
        </div>
      ),
    },
    {
      key: 'count_date',
      label: 'Count Date',
      align: 'center',
      width: 120,
      render: (value) => (
        <div className="text-center text-dark font-monospace" style={{ minWidth: '110px' }}>
          {value ? new Date(value).toLocaleDateString('en-GB') : '—'}
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      width: 150,
      align: 'center',
      render: (value, record) => {
        let bgVariant = 'secondary'
        const labelText = record.status_display || value || '—'

        if (value === 'DRAFT') {
          bgVariant = 'light text-dark border'
        } else if (value === 'COUNTED') {
          bgVariant = 'primary'
        } else if (value === 'ADJUSTED') {
          bgVariant = 'success'
        }

        return (
          <Badge bg={bgVariant} className="fw-semibold">
            {labelText}
          </Badge>
        )
      },
    },
  ], [])

  const actions = useMemo(() => [
    {
      key: 'view',
      label: 'View',
      icon: 'solar:eye-broken',
      variant: 'soft-info',
      onClick: onView,
    },
    // {
    //   key: 'delete',
    //   label: 'Delete',
    //   icon: 'solar:trash-bin-trash-broken',
    //   variant: 'soft-danger',
    //   visible: () => can.canDelete || can.delete,
    //   visibleWhen: (record) => record.status === 'DRAFT',
    //   onClick: onDelete,
    // },
    {
      key: 'history',
      label: 'View History',
      icon: 'solar:history-broken',
      variant: 'soft-secondary',
      visible: () => can.canAuditView || can.auditView,
      onClick: onHistory,
    },
  ], [can.canDelete, can.delete, can.canAuditView, can.auditView, onView, onDelete, onHistory])

  return { columns, actions, searchPlaceholder: 'Search by count no...' }
}
