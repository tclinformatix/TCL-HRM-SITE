'use client'

import React, { useMemo } from 'react'
import { formatNumber } from '@/utils/numberFormatter'

export const useLineItemsTable = ({
  isDraft,
  canUpdate,
  canAuditView,
  deletingId,
  handleStartEdit,
  handleDeleteClick,
  handleStartHistory,
}) => {
  const formatVal = (v) => {
    return formatNumber(v, { minimumFractionDigits: 3, maximumFractionDigits: 3 })
  }

  const columns = useMemo(() => [
    {
      key: 'line_no',
      label: 'Line No',
      align: 'center',
      width: 80,
      render: (value) => (
        <span className="font-monospace text-dark fw-medium">{value || '—'}</span>
      ),
    },
    {
      key: 'item_name',
      label: 'Item Details',
      width: 250,
      render: (_, record) => (
        <div className="text-wrap" style={{ whiteSpace: 'normal', minWidth: '180px' }}>
          <span className="fw-semibold text-dark d-block fs-12">{record.item_name}</span>
          <small className="text-muted font-monospace fs-10">{record.item_sku}</small>
        </div>
      ),
    },
    {
      key: 'quantity',
      label: 'Qty',
      align: 'end',
      width: 110,
      render: (value) => (
        <span className="font-monospace fw-semibold text-dark pe-1">{formatVal(value)}</span>
      ),
    },
    {
      key: 'base_uom_symbol',
      label: 'Base UoM',
      align: 'center',
      width: 100,
      render: (value) => (
        <span className="badge bg-light text-secondary border fs-10 fw-normal">{value || '—'}</span>
      ),
    },
    {
      key: 'entered_quantity',
      label: 'Entered Qty',
      align: 'end',
      width: 120,
      render: (value) => (
        <span className="font-monospace fw-semibold text-dark pe-1">{formatVal(value)}</span>
      ),
    },
    {
      key: 'entered_uom_symbol',
      label: 'Entered UoM',
      align: 'center',
      width: 110,
      render: (value) => (
        <span className="badge bg-secondary-subtle text-secondary fs-10 fw-medium px-2 py-1">{value || '—'}</span>
      ),
    },
    {
      key: 'bin_code',
      label: 'Bin',
      align: 'center',
      width: 140,
      render: (value) => (
        <span className="font-monospace text-dark fs-11 fw-medium">{value || '—'}</span>
      ),
    },
    {
      key: 'batch_number',
      label: 'Batch',
      align: 'center',
      width: 120,
      render: (value) => (
        value ? (
          <span className="badge bg-light text-dark font-monospace fs-10 border px-2 py-1">{value}</span>
        ) : (
          <span className="text-muted">—</span>
        )
      ),
    },
    {
      key: 'unit_cost',
      label: 'Unit Cost',
      align: 'end',
      width: 120,
      render: (value) => (
        <span className="font-monospace text-dark fw-medium pe-2">{formatVal(value)}</span>
      ),
    },
    {
      key: 'total_cost',
      label: 'Total Cost',
      align: 'end',
      width: 130,
      render: (value) => (
        <span className="font-monospace fw-bold text-dark pe-2">{formatVal(value)}</span>
      ),
    },
    {
      key: 'remarks',
      label: 'Remarks',
      width: 180,
      render: (value) => (
        value ? <span className="fs-12 text-wrap text-secondary">{value}</span> : <span className="text-muted">—</span>
      ),
    },
  ], [])

  const actions = useMemo(() => {
    const showActions = isDraft && canUpdate
    const list = []
    if (showActions) {
      list.push(
        {
          key: 'edit',
          label: 'Edit',
          icon: 'solar:pen-2-broken',
          variant: 'soft-warning',
          onClick: handleStartEdit,
        },
        {
          key: 'delete',
          label: 'Delete',
          icon: 'solar:trash-bin-trash-broken',
          variant: 'soft-danger',
          loading: (record) => deletingId === record.id,
          onClick: handleDeleteClick,
        }
      )
    }
    if (canAuditView) {
      list.push({
        key: 'history',
        label: 'History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        onClick: handleStartHistory,
      })
    }
    return list
  }, [isDraft, canUpdate, deletingId, canAuditView, handleStartEdit, handleDeleteClick, handleStartHistory])

  return { columns, actions }
}
