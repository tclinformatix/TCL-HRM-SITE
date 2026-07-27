'use client'

import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { fmtMoney, isMaterial, STATUS_VARIANT } from '../components/reconHelpers'

/**
 * Columns for the reconciliation register. The two columns that matter are RESIDUAL
 * and DRIFT — the gross variance on its own says nothing about whether anyone needs
 * to act, because a fully-explained gap is a normal month-end position.
 */
export const useReconciliationTableConfig = ({ can, onView, onHistory } = {}) => {
  const columns = useMemo(
    () => [
      {
        key: 'reconciliation_no',
        label: 'Reconciliation No',
        underlineOnHover: true,
        width: 180,
        copyable: true,
        render: (value) => (
          <div className="text-wrap text-secondary font-monospace" style={{ whiteSpace: 'normal', minWidth: '170px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'period_name',
        label: 'Period',
        width: 160,
        render: (value, row) => (
          <div className="text-wrap" style={{ whiteSpace: 'normal', minWidth: '150px' }}>
            <div className="text-dark">{value || '—'}</div>
            <small className="text-muted font-monospace">as at {row?.as_of_date ? new Date(row.as_of_date).toLocaleDateString('en-GB') : '—'}</small>
          </div>
        ),
      },
      {
        key: 'status',
        label: 'Status',
        align: 'center',
        width: 140,
        render: (value, row) => (
          <Badge bg={STATUS_VARIANT[value] || 'secondary'} className="fw-semibold">
            {row?.status_display || value || '—'}
          </Badge>
        ),
      },
      {
        key: 'gross_variance',
        label: 'Gross Variance',
        align: 'end',
        width: 150,
        render: (value) => (
          <div className="text-end font-monospace text-secondary" style={{ minWidth: '130px' }}>
            {fmtMoney(value)}
          </div>
        ),
      },
      {
        key: 'residual_variance',
        label: 'Unexplained',
        align: 'end',
        width: 150,
        render: (value) => (
          <div className={`text-end font-monospace fw-bold ${isMaterial(value) ? 'text-danger' : 'text-success'}`} style={{ minWidth: '130px' }}>
            {fmtMoney(value)}
          </div>
        ),
      },
      {
        key: 'subledger_drift',
        label: 'Subledger Drift',
        align: 'end',
        width: 150,
        render: (value) => (
          <div className={`text-end font-monospace ${isMaterial(value) ? 'text-danger fw-bold' : 'text-muted'}`} style={{ minWidth: '130px' }}>
            {fmtMoney(value)}
          </div>
        ),
      },
      {
        key: 'is_reconciled',
        label: 'Tie-out',
        align: 'center',
        width: 110,
        render: (value) => (
          <Badge bg={value ? 'soft-success' : 'soft-danger'} text={value ? 'success' : 'danger'} className="fw-semibold">
            {value ? 'Clean' : 'Open'}
          </Badge>
        ),
      },
    ],
    [],
  )

  const actions = useMemo(() => {
    const list = []
    if (can?.view && onView) {
      list.push({ key: 'view', label: 'View', icon: 'solar:eye-broken', onClick: onView })
    }
    if (can?.auditViewModel && onHistory) {
      list.push({ key: 'history', label: 'History', icon: 'solar:history-broken', onClick: onHistory })
    }
    return list
  }, [can, onView, onHistory])

  return { columns, actions, searchPlaceholder: 'Search by reconciliation no or period…' }
}
