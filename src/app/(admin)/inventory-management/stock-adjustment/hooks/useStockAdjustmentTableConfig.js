'use client'

import { useMemo, useCallback } from 'react'
import { Badge } from 'react-bootstrap'
import { formatNumber } from '@/utils/numberFormatter'

// Loss reasons read red, stock gains green, and the neutral ones (count variance,
// revaluation, other) stay grey — so a list of adjustments shows at a glance where
// inventory value is being destroyed versus merely reclassified.
const LOSS_REASONS = new Set([
  'THEFT', 'DAMAGE', 'EXPIRY', 'SPOILAGE', 'SHRINKAGE', 'OBSOLESCENCE',
])
const GAIN_REASONS = new Set(['FOUND_STOCK'])

const reasonVariant = (code) => {
  if (LOSS_REASONS.has(code)) return 'danger'
  if (GAIN_REASONS.has(code)) return 'success'
  return 'secondary'
}

export const useStockAdjustmentTableConfig = ({
  can,
  onView,
  onHistory,
  onDelete,
  onExportPdf,
  exportingId = null,
}) => {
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
      key: 'reason_code',
      label: 'Reason',
      width: 170,
      render: (value, record) => (
        <div className="text-wrap" style={{ whiteSpace: 'normal', minWidth: '150px' }}>
          <Badge bg={reasonVariant(value)} className="fw-semibold">
            {record?.reason_code_display || value || '—'}
          </Badge>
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
          <Badge className={`badge-soft-${value ? 'danger' : 'secondary'} fw-semibold`}>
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
      key: 'exportPdf',
      label: 'Adjustment Receipt PDF',
      title: 'View Stock Adjustment Receipt PDF',
      icon: 'solar:file-download-broken',
      variant: 'soft-success',
      visible: () => can.canExport,
      loading: (row) => exportingId === row.id,
      onClick: onExportPdf,
    },
    {
      key: 'history',
      label: 'View History',
      icon: 'solar:history-broken',
      variant: 'soft-secondary',
      visible: () => can.canAuditView,
      onClick: onHistory,
    },
  ], [can.canDelete, can.canAuditView, can.canExport, onView, onDelete, onHistory, onExportPdf, exportingId])

  return { columns, actions, searchPlaceholder: 'search by adjustment no, status...' }
}

export { LOSS_REASONS, GAIN_REASONS, reasonVariant }
