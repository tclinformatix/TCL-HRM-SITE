'use client'

import { useMemo, useCallback } from 'react'
import { Badge } from 'react-bootstrap'
import { formatNumber } from '@/utils/numberFormatter'

export const useMaterialIssueTable = ({ can, onView, onHistory, onDelete }) => {
  const formatAmount = useCallback((value) => {
    return formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 })
  }, [])

  const columns = useMemo(() => [
    {
      key: 'issue_no',
      label: 'Issue No',
      underlineOnHover: true,
      width: 150,
      render: (value) => (
        <div className="text-wrap fw-semibold text-dark font-monospace" style={{ whiteSpace: 'normal', minWidth: '150px' }}>
          {value || '—'}
        </div>
      ),
    },
    {
      key: 'issue_date',
      label: 'Issue Date',
      align: 'center',
      width: 120,
      render: (value) => (
        <div className="text-center text-dark font-monospace" style={{ minWidth: '120px' }}>
          {value ? new Date(value).toLocaleDateString('en-GB') : '—'}
        </div>
      ),
    },
    {
      key: 'warehouse_name',
      label: 'Warehouse',
      width: 150,
      render: (value) => (
        <div className="text-wrap text-dark" style={{ whiteSpace: 'normal', minWidth: '150px' }}>
          {value || '—'}
        </div>
      ),
    },
    {
      key: 'project',
      label: 'Project',
      width: 150,
      render: (value) => (
        <div className="text-wrap text-dark font-monospace" style={{ whiteSpace: 'normal', minWidth: '120px' }}>
          {value || '—'}
        </div>
      ),
    },
    {
      key: 'requisition',
      label: 'Requisition',
      width: 200,
      render: (value) => (
        <div className="text-wrap text-muted font-monospace" style={{ whiteSpace: 'normal', minWidth: '200px' }}>
          {value || '—'}
        </div>
      ),
    },
    {
      key: 'purpose',
      label: 'Purpose',
      width: 180,
      render: (value) => (
        <div className="text-wrap text-muted fs-12" style={{ whiteSpace: 'normal' }}>
          {value || '—'}
        </div>
      ),
    },
    {
      key: 'issue_value_base',
      label: 'Issue Value',
      align: 'end',
      width: 140,
      render: (value) => (
        <div className="text-end font-monospace fw-semibold text-dark pe-2">
          {formatAmount(value)}
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      align: 'center',
      width: 120,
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
        }

        return (
          <Badge bg={bgVariant} className="fw-semibold">
            {labelText}
          </Badge>
        )
      },
    },
    {
      key: 'is_reversed',
      label: 'Reversed',
      align: 'center',
      width: 100,
      render: (value) => (
        <div className="text-center" style={{ minWidth: '80px' }}>
          {value ? (
            <Badge bg="danger" className="fw-semibold">
              Reversed
            </Badge>
          ) : (
            <span className="text-muted">—</span>
          )}
        </div>
      ),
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
      visible: () => can.delete,
      visibleWhen: (record) => record.status === 'DRAFT',
      onClick: onDelete,
    },
    {
      key: 'history',
      label: 'View History',
      icon: 'solar:history-broken',
      variant: 'soft-secondary',
      visible: () => can.auditView,
      onClick: onHistory,
    },
  ], [can.delete, can.auditView, onView, onDelete, onHistory])

  return { columns, actions, searchPlaceholder: 'search by issue no, status...' }
}
