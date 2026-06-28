'use client'

import { useMemo, useCallback } from 'react'
import { Badge } from 'react-bootstrap'
import { formatNumber } from '@/utils/numberFormatter'

export const useDebitNoteTableConfig = ({ can, onView, onHistory }) => {
  const formatAmount = useCallback((value) => {
    return formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 })
  }, [])

  const columns = useMemo(() => [
    {
      key: 'debit_note_no',
      label: 'Debit Note No',
      underlineOnHover: true,
      width: 150,
      render: (value) => (
        <div className="text-wrap fw-semibold text-dark font-monospace" style={{ whiteSpace: 'normal', minWidth: '150px' }}>
          {value || '—'}
        </div>
      ),
    },
    {
      key: 'created_at',
      label: 'Date',
      align: 'center',
      width: 120,
      render: (value) => (
        <div className="text-center text-dark font-monospace" style={{ minWidth: '120px' }}>
          {value ? new Date(value).toLocaleDateString() : '—'}
        </div>
      ),
    },
    {
      key: 'qc_no',
      label: 'QC Ref No',
      width: 150,
      render: (value) => (
        <div className="text-wrap text-dark font-monospace" style={{ whiteSpace: 'normal', minWidth: '150px' }}>
          {value || '—'}
        </div>
      ),
    },
    {
      key: 'grn_no',
      label: 'GRN No',
      width: 150,
      render: (value) => (
        <div className="text-wrap text-dark font-monospace" style={{ whiteSpace: 'normal', minWidth: '150px' }}>
          {value || '—'}
        </div>
      ),
    },
    {
      key: 'supplier_name',
      label: 'Supplier',
      width: 180,
      render: (value) => (
        <div className="text-wrap text-muted fw-semibold fs-12" style={{ whiteSpace: 'normal' }}>
          {value || '—'}
        </div>
      ),
    },
    {
      key: 'reason_type_display',
      label: 'Reason Type',
      width: 180,
      render: (value) => (
        <div className="text-wrap text-muted fs-12" style={{ whiteSpace: 'normal' }}>
          {value || '—'}
        </div>
      ),
    },
    {
      key: 'total_amount_base',
      label: 'Debit Amount',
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
      key: 'history',
      label: 'View History',
      icon: 'solar:history-broken',
      variant: 'soft-secondary',
      visible: () => can.auditView,
      onClick: onHistory,
    }
  ], [can.auditView, onView, onHistory])

  return { columns, actions, searchPlaceholder: 'search by debit note no, qc no...' }
}
