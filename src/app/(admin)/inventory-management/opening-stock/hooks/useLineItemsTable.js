'use client'

import React, { useMemo } from 'react'
import { Form } from 'react-bootstrap'
import { formatNumber } from '@/utils/numberFormatter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

export const useLineItemsTable = ({
  isDraft,
  canUpdate,
  canAuditView,
  editingLineId,
  editingData,
  setEditingData,
  binOptions,
  binDropdown = {},
  submittingId,
  deletingId,
  handleSaveEdit,
  handleCancelEdit,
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
      width: 50,
      render: (value) => (
        <span className="font-monospace text-dark fw-medium">{value || '—'}</span>
      ),
    },
    {
      key: 'item_name',
      label: 'Item Details',
      width: 180,
      render: (_, record) => (
        <div className="text-wrap" style={{ whiteSpace: 'normal', minWidth: '140px' }}>
          <span className="fw-semibold text-dark d-block fs-12">{record.item_name}</span>
          <small className="text-muted font-monospace fs-10">{record.item_sku}</small>
        </div>
      ),
    },
    {
      key: 'quantity',
      label: 'Qty',
      align: 'end',
      width: 80,
      render: (value, record) => {
        const isEditing = editingLineId === record.id
        if (isEditing) {
          const qty = Number(editingData.entered_quantity) || 0
          return (
            <span className="font-monospace fw-semibold text-dark pe-1">{formatVal(qty)}</span>
          )
        }
        return (
          <span className="font-monospace fw-semibold text-dark pe-1">{formatVal(value)}</span>
        )
      },
    },
    {
      key: 'base_uom_symbol',
      label: 'Base UoM',
      align: 'center',
      width: 80,
      render: (value) => (
        <span className="badge bg-light text-secondary border fs-10 fw-normal">{value || '—'}</span>
      ),
    },
    {
      key: 'entered_quantity',
      label: 'Entered Qty',
      align: 'end',
      width: 100,
      render: (value, record) => {
        const isEditing = editingLineId === record.id
        if (isEditing) {
          return (
            <div style={{ minWidth: '80px' }}>
              <Form.Control
                type="number"
                size="sm"
                step="0.001"
                min="0.001"
                value={editingData.entered_quantity}
                onChange={(e) => setEditingData((prev) => ({ ...prev, entered_quantity: e.target.value }))}
                className="font-monospace text-end border-primary fw-medium px-1"
              />
            </div>
          )
        }
        return (
          <span className="font-monospace fw-semibold text-dark pe-1">{formatVal(value)}</span>
        )
      },
    },
    {
      key: 'entered_uom_symbol',
      label: 'Entered UoM',
      align: 'center',
      width: 90,
      render: (value) => (
        <span className="badge bg-secondary-subtle text-secondary fs-10 fw-medium px-2 py-1">{value || '—'}</span>
      ),
    },
    {
      key: 'bin_code',
      label: 'Bin',
      align: 'center',
      width: 130,
      render: (value, record) => {
        const isEditing = editingLineId === record.id
        if (isEditing) {
          return (
            <div style={{ minWidth: '110px' }}>
              <UniversalSearchableDropdown
                size="sm"
                {...binDropdown}
                options={binOptions}
                value={editingData.bin_id}
                onChange={(e) => setEditingData((prev) => ({ ...prev, bin_id: e.target.value }))}
                placeholder="Bin"
                showIcon={false}
              />
            </div>
          )
        }
        return (
          <span className="font-monospace text-dark fs-11 fw-medium">{value || '—'}</span>
        )
      },
    },
    {
      key: 'batch_number',
      label: 'Batch',
      align: 'center',
      width: 80,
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
      width: 95,
      render: (value, record) => {
        const isEditing = editingLineId === record.id
        if (isEditing) {
          return (
            <div style={{ minWidth: '85px' }}>
              <Form.Control
                type="number"
                size="sm"
                step="0.001"
                min="0"
                value={editingData.unit_cost}
                onChange={(e) => setEditingData((prev) => ({ ...prev, unit_cost: e.target.value }))}
                className="font-monospace text-end border-primary fw-medium px-1"
              />
            </div>
          )
        }
        return (
          <span className="font-monospace text-dark fw-medium pe-2">{formatVal(value)}</span>
        )
      },
    },
    {
      key: 'total_cost',
      label: 'Total Cost',
      align: 'end',
      width: 95,
      render: (value, record) => {
        const isEditing = editingLineId === record.id
        if (isEditing) {
          const qty = Number(editingData.entered_quantity) || 0
          const cost = Number(editingData.unit_cost) || 0
          return (
            <span className="font-monospace fw-bold text-dark pe-2">{formatVal(qty * cost)}</span>
          )
        }
        return (
          <span className="font-monospace fw-bold text-dark pe-2">{formatVal(value)}</span>
        )
      },
    },
    {
      key: 'remarks',
      label: 'Remarks',
      width: 140,
      render: (value, record) => {
        const isEditing = editingLineId === record.id
        if (isEditing) {
          return (
            <div style={{ minWidth: '120px' }}>
              <Form.Control
                as="textarea"
                rows={1}
                value={editingData.remarks}
                onChange={(e) => setEditingData((prev) => ({ ...prev, remarks: e.target.value }))}
                placeholder="Remarks"
                className="border-primary"
              />
            </div>
          )
        }
        return (
          value ? <span className="fs-12 text-wrap text-secondary">{value}</span> : <span className="text-muted">—</span>
        )
      },
    },
  ], [editingLineId, editingData, binOptions, binDropdown])

  const actions = useMemo(() => {
    const showActions = isDraft && canUpdate
    const list = []
    if (showActions) {
      list.push(
        {
          key: 'edit-save',
          label: 'Save',
          icon: 'solar:check-circle-broken',
          variant: 'soft-success',
          visibleWhen: (record) => editingLineId === record.id,
          loading: (record) => submittingId === record.id,
          onClick: (record) => handleSaveEdit(record.id),
        },
        {
          key: 'edit-cancel',
          label: 'Cancel',
          icon: 'solar:close-circle-broken',
          variant: 'soft-secondary',
          visibleWhen: (record) => editingLineId === record.id,
          disabled: (record) => submittingId === record.id,
          onClick: handleCancelEdit,
        },
        {
          key: 'edit-start',
          label: 'Edit',
          icon: 'solar:pen-2-broken',
          variant: 'soft-warning',
          visibleWhen: (record) => editingLineId !== record.id,
          disabled: (record) => editingLineId !== null && editingLineId !== record.id,
          onClick: handleStartEdit,
        },
        {
          key: 'delete-confirm',
          label: 'Delete',
          icon: 'solar:trash-bin-trash-broken',
          variant: 'soft-danger',
          visibleWhen: (record) => editingLineId !== record.id,
          disabled: (record) => (deletingId === record.id) || (editingLineId !== null),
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
        visibleWhen: (record) => editingLineId !== record.id,
        disabled: () => editingLineId !== null,
        onClick: handleStartHistory,
      })
    }
    return list
  }, [
    isDraft,
    canUpdate,
    deletingId,
    canAuditView,
    editingLineId,
    submittingId,
    handleSaveEdit,
    handleCancelEdit,
    handleStartEdit,
    handleDeleteClick,
    handleStartHistory,
  ])

  return { columns, actions }
}
