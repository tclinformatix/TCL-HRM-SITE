'use client'

import { useMemo, useCallback } from 'react'
import { Badge } from 'react-bootstrap'
import { formatNumber } from '@/utils/numberFormatter'

export const useStockTransferTableConfig = ({
  onView,
  onHistory,
  onDelete,
  onExportPdf,
  canExport = false,
  exportingId = null,
}) => {
  const formatAmount = useCallback((value) => {
    return formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 })
  }, [])

  const columns = useMemo(() => [
    {
      key: 'transfer_no',
      label: 'Transfer No',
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
      key: 'source_destination',
      label: 'Source → Destination',
      width: 250,
      render: (_, record) => (
        <div className="text-wrap text-dark" style={{ whiteSpace: 'normal', minWidth: '220px' }}>
          <span className="fw-semibold">{record.source_warehouse_name || '—'}</span>
          <span className="mx-2 text-muted">→</span>
          <span>{record.destination_warehouse_name || '—'}</span>
        </div>
      ),
    },
    {
      key: 'transfer_date',
      label: 'Transfer Date',
      align: 'center',
      width: 120,
      render: (value) => (
        <div className="text-center text-dark font-monospace" style={{ minWidth: '110px' }}>
          {value ? new Date(value).toLocaleDateString('en-GB') : '—'}
        </div>
      ),
    },
    {
      key: 'transfer_value_base',
      label: 'Value',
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
      align: 'center',
      width: 120,
    },
  ], [formatAmount])

  const actions = useMemo(() => [
    {
      key: 'view',
      onClick: onView,
    },
    {
      key: 'delete',
      visibleWhen: (record) => record.status === 'DRAFT',
      onClick: onDelete,
    },
    {
      key: 'exportPdf',
      label: 'Transfer Note PDF',
      title: 'View Transfer Note PDF',
      icon: 'solar:file-download-broken',
      variant: 'soft-success',
      visible: canExport,
      loading: (row) => exportingId === row.id,
      onClick: onExportPdf,
    },
    {
      key: 'history',
      onClick: onHistory,
    },
  ], [onView, onDelete, onHistory, onExportPdf, canExport, exportingId])

  return { columns, actions, searchPlaceholder: 'search by transfer no, status...' }
}
