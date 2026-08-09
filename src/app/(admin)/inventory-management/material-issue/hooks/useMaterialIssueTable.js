'use client'

import { useMemo, useCallback } from 'react'
import { Badge, Form } from 'react-bootstrap'
import { formatNumber } from '@/utils/numberFormatter'
import CopyButton from '@/components/ui/CopyButton'

export const useMaterialIssueTable = ({
  can,
  onView,
  onHistory,
  onDelete,
  onExportPdf,
  exportingId = null,
  // Selection support for bulk submit. The checkbox column is dropped by the page
  // when selection mode is off — see `filteredColumns` there.
  selectedIds = [],
  onSelectRow = () => { },
  isAllSelected = false,
  onSelectAll = () => { },
  isSelectable = () => true,
}) => {
  const formatAmount = useCallback((value) => {
    return formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 })
  }, [])

  const columns = useMemo(() => [
    {
      key: 'checkbox',
      label: (
        <Form.Check
          type="checkbox"
          checked={isAllSelected}
          onChange={(e) => onSelectAll(e.target.checked)}
          className="mb-0"
        />
      ),
      width: 40,
      render: (value, record) =>
        isSelectable(record) ? (
          <Form.Check
            type="checkbox"
            checked={selectedIds.includes(record.id)}
            onChange={(e) => onSelectRow(record.id, e.target.checked)}
            onClick={(e) => e.stopPropagation()}
            className="mb-0"
          />
        ) : (
          // Only drafts can be submitted, so anything else is not selectable.
          <span className="text-muted">—</span>
        ),
    },
    {
      key: 'issue_no',
      label: 'Issue No',
      underlineOnHover: true,
      width: 150,
      copyable: true,
      render: (value) => (
        <div className="text-wrap text-secondary font-monospace" style={{ whiteSpace: 'normal', minWidth: '150px' }}>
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
      width: 160,
      render: (value, record) => (
        <div className="d-flex flex-column" style={{ whiteSpace: 'normal', minWidth: '160px' }}>
          <span className="text-dark fw-medium d-block text-wrap">{value || '—'}</span>
          <small className="text-muted d-flex align-items-center gap-1 justify-content-between">
            {record.warehouse_code || '—'}
            {record.warehouse_code && (
              <CopyButton text={String(record.warehouse_code)} label="Warehouse Code" />
            )}
          </small>
        </div>
      ),
    },
    {
      key: 'project_name',
      label: 'Project',
      width: 180,
      render: (value, record) => (
        <div className="d-flex flex-column" style={{ whiteSpace: 'normal', minWidth: '180px' }}>
          <span className="text-dark fw-medium d-block text-wrap">{value || '—'}</span>
          <small className="text-muted d-flex align-items-center gap-1 justify-content-between">
            {record.project || '—'}
            {record.project && (
              <CopyButton text={String(record.project)} label="Project Code" />
            )}
          </small>
        </div>
      ),
    },
    {
      key: 'requisition',
      label: 'Requisition No',
      width: 180,
      copyable: true,
      render: (value) => (
        <div className="text-wrap text-muted font-monospace" style={{ whiteSpace: 'normal', minWidth: '180px' }}>
          {value || '—'}
        </div>
      ),
    },
    {
      // Where the issued stock came from. Present when the issue was raised against a
      // GRN, or when approval traced the consumption back to one.
      key: 'source_grn_no',
      label: 'Source GRN',
      width: 170,
      render: (value) => (
        <div className="text-wrap text-muted font-monospace" style={{ whiteSpace: 'normal', minWidth: '170px' }}>
          {value || '—'}
        </div>
      ),
    },
    {
      key: 'purchase_order_no',
      label: 'Purchase Order',
      width: 170,
      render: (value) => (
        <div className="text-wrap text-muted font-monospace" style={{ whiteSpace: 'normal', minWidth: '170px' }}>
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
  ], [formatAmount, isAllSelected, onSelectAll, onSelectRow, selectedIds, isSelectable])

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
      key: 'exportPdf',
      label: 'Issue Receipt PDF',
      title: 'View Material Issue Receipt PDF',
      icon: 'solar:file-download-broken',
      variant: 'soft-success',
      visible: () => can.export,
      loading: (row) => exportingId === row.id,
      onClick: onExportPdf,
    },
    {
      key: 'history',
      label: 'View History',
      icon: 'solar:history-broken',
      variant: 'soft-secondary',
      visible: () => can.auditView,
      onClick: onHistory,
    },
  ], [can.delete, can.auditView, can.export, onView, onDelete, onHistory, onExportPdf, exportingId])

  return { columns, actions, searchPlaceholder: 'search by issue no, status...' }
}
