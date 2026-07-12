'use client'

import { useMemo, useCallback } from 'react'
import { Badge } from 'react-bootstrap'
import { formatNumber } from '@/utils/numberFormatter'

export const useStockAdjustmentTableConfig = ({ can, onView, onHistory, onDelete }) => {
  const formatAmount = useCallback((value) => {
    return formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 })
  }, [])

  const columns = useMemo(() => [
    {
      key: 'adjustment_no',
      label: 'Adjustment No',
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
      key: 'adjustment_date',
      label: 'Adjustment Date',
      align: 'center',
      width: 120,
      render: (value) => (
        <div className="text-center text-dark font-monospace" style={{ minWidth: '110px' }}>
          {value ? new Date(value).toLocaleDateString('en-GB') : '—'}
        </div>
      ),
    },
    {
      key: 'adjustment_value_base',
      label: 'Net Value',
      align: 'end',
      width: 140,
      render: (value) => (
        <div className="text-end font-monospace fw-semibold text-dark pe-2">
          {formatAmount(value)}
        </div>
      ),
    },
    {
      key: 'is_reversed',
      label: 'Reversed',
      align: 'center',
      width: 100,
      render: (value) => (
        <div className="text-center" style={{ minWidth: '80px' }}>
          <Badge bg={value ? 'danger' : 'secondary'} className="fw-semibold">
            {value ? 'Yes' : 'No'}
          </Badge>
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      width: 120,
      align: 'center',
      render: (value, record) => {
        let bgVariant = 'secondary'
        const labelText = record.status_display || value || '—'

        if (value === 'DRAFT') {
          bgVariant = 'light text-dark border'
        } else if (value === 'PENDING_APPROVAL') {
          bgVariant = 'warning'
        } else if (value === 'APPROVED') {
          bgVariant = 'success'
        } else if (value === 'REJECTED') {
          bgVariant = 'danger'
        } else if (value === 'REVERSED') {
          bgVariant = 'dark text-light'
        }

        return (
          <Badge bg={bgVariant} className="fw-semibold">
            {labelText}
          </Badge>
        )
      },
    },
  ], [formatAmount])

  const actions = useMemo(() => [
    {
      key: 'view',
      label: 'View',
      icon: 'solar:eye-broken',
      variant: 'soft-info',
      onClick: onView,
    },
    {
      key: 'delete',
      label: 'Delete',
      icon: 'solar:trash-bin-trash-broken',
      variant: 'soft-danger',
      visible: () => can.canDelete,
      visibleWhen: (record) => record.status === 'DRAFT',
      onClick: onDelete,
    },
    {
      key: 'history',
      label: 'View History',
      icon: 'solar:history-broken',
      variant: 'soft-secondary',
      visible: () => can.canAuditView,
      onClick: onHistory,
    },
  ], [can.canDelete, can.canAuditView, onView, onDelete, onHistory])

  return { columns, actions, searchPlaceholder: 'search by adjustment no, status...' }
}
