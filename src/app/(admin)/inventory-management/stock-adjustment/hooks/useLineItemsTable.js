'use client'

import { useMemo, useCallback } from 'react'
import { Form, Badge } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { formatNumber } from '@/utils/numberFormatter'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

export const useLineItemsTable = ({
  canUpdate,
  isDraft,
  editingLineId,
  editingData,
  setEditingData,
  uomOptions,
  uomDropdown = {},
  binOptions,
  binDropdown = {},
  editingBatchOptions,
  batchDropdown = {},
  directionOptions,
  submittingId,
  deletingId,
  canAuditView = false,
  onLineHistory,
  handleSaveEdit,
  handleCancelEdit,
  handleStartEdit,
  handleDeleteClick,
}) => {
  const formatAmount = useCallback((value) => {
    return formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 })
  }, [])

  const columns = useMemo(() => {
    return [
      {
        key: 'item_name',
        label: 'Item Details',
        
        width: 220,
        render: (_, record) => {
          return (
            <div className="text-wrap" style={{ whiteSpace: 'normal', minWidth: '180px' }}>
              <span className="fw-semibold text-dark d-block fs-12">{record.item_name || record.item}</span>
              <small className="text-muted font-monospace fs-10">{record.item_sku}</small>
            </div>
          )
        },
      },
      {
        key: 'direction',
        label: 'Direction',
        align: 'center',
        width: 120,
        render: (value, record) => {
          const isEditing = editingLineId === record.id
          if (isEditing) {
            return (
              <div style={{ minWidth: '110px' }}>
                <UniversalSearchableDropdown
                  size="sm"
                  options={directionOptions}
                  value={editingData.direction}
                  onChange={(e) => {
                    const newDir = e.target.value
                    setEditingData((prev) => ({
                      ...prev,
                      direction: newDir,
                      unit_cost: newDir === 'OUT' ? '' : prev.unit_cost,
                    }))
                  }}
                  placeholder="Direction"
                  showIcon={false}
                />
              </div>
            )
          }
          const isIN = value === 'IN'
          return (
            <div className="text-center">
              <Badge
                bg={isIN ? 'success' : 'danger'}
                className="fw-semibold px-2 py-1"
              >
                {record.direction_display || (isIN ? 'Write-on (IN)' : 'Write-off (OUT)')}
              </Badge>
            </div>
          )
        },
      },
      {
        key: 'quantity',
        label: 'Base Qty',
        align: 'end',
        width: 125,
        render: (value) => (
          <span className="font-monospace fw-semibold text-dark pe-1">
            {formatAmount(value)}
          </span>
        ),
      },
      {
        key: 'entered_quantity',
        label: 'Entered Qty',
        align: 'end',
        width: 120,
        render: (value, record) => {
          const isEditing = editingLineId === record.id
          if (isEditing) {
            return (
              <div style={{ minWidth: '110px' }}>
                <Form.Control
                  type="number"
                  size="sm"
                  step="0.001"
                  min="0.001"
                  value={editingData.entered_quantity}
                  onChange={(e) => setEditingData((prev) => ({ ...prev, entered_quantity: e.target.value }))}
                  className="font-monospace text-end border-primary fw-medium"
                />
              </div>
            )
          }
          return (
            <span className="font-monospace fw-semibold text-dark pe-1">
              {formatAmount(value)}
            </span>
          )
        },
      },
      {
        key: 'entered_uom_id',
        label: 'UoM',
        align: 'start',
        width: 110,
        render: (value, record) => {
          const isEditing = editingLineId === record.id
          if (isEditing) {
            return (
              <div style={{ minWidth: '100px' }}>
                <UniversalSearchableDropdown
                  size="sm"
                  {...uomDropdown}
                  options={uomOptions}
                  value={editingData.entered_uom_id}
                  onChange={(e) => setEditingData((prev) => ({ ...prev, entered_uom_id: e.target.value }))}
                  placeholder="Select UOM"
                  showIcon={false}
                />
              </div>
            )
          }
          return record.entered_uom_symbol ? (
            <span className="badge bg-secondary-subtle text-secondary fs-11 fw-medium px-2 py-1">
              {record.entered_uom_symbol}
            </span>
          ) : <span>—</span>
        },
      },
      {
        key: 'bin_id',
        label: 'Bin',
        align: 'start',
        width: 150,
        render: (value, record) => {
          const isEditing = editingLineId === record.id
          if (isEditing) {
            return (
              <div style={{ minWidth: '140px' }}>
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
          return record.bin_code ? (
            <div className="d-flex align-items-center gap-1">
              <IconifyIcon icon="solar:map-arrow-left-broken" className="text-muted fs-14" />
              <span className="font-monospace text-dark fs-12 fw-medium">{record.bin_code}</span>
            </div>
          ) : <span>—</span>
        },
      },
      {
        key: 'batch_id',
        label: 'Batch',
        align: 'start',
        width: 120,
        render: (value, record) => {
          const isEditing = editingLineId === record.id
          if (isEditing) {
            return (
              <div style={{ minWidth: '110px' }}>
                <UniversalSearchableDropdown
                  size="sm"
                  {...batchDropdown}
                  options={editingBatchOptions}
                  value={editingData.batch_id}
                  onChange={(e) => setEditingData((prev) => ({ ...prev, batch_id: e.target.value }))}
                  placeholder="Batch"
                  showIcon={false}
                  disabled={!editingData.item_id}
                />
              </div>
            )
          }
          return record.batch_number ? (
            <span className="badge bg-light text-dark font-monospace fs-11 border px-2 py-1">
              {record.batch_number}
            </span>
          ) : <span className="text-muted">—</span>
        },
      },
      {
        key: 'unit_cost',
        label: 'Unit Cost',
        align: 'end',
        width: 120,
        render: (value, record) => {
          const isEditing = editingLineId === record.id
          const isOUT = record.direction === 'OUT' || editingData?.direction === 'OUT'
          if (isEditing) {
            return (
              <div style={{ minWidth: '110px' }}>
                <Form.Control
                  type="number"
                  size="sm"
                  step="0.01"
                  min="0.01"
                  value={isOUT ? '' : editingData.unit_cost}
                  onChange={(e) => setEditingData((prev) => ({ ...prev, unit_cost: e.target.value }))}
                  className="font-monospace text-end border-primary fw-medium"
                  disabled={isOUT}
                  placeholder={isOUT ? 'WAVG' : 'Cost'}
                />
              </div>
            )
          }
          return (
            <span className="font-monospace text-dark fw-medium pe-2">
              {isOUT ? '—' : formatAmount(value)}
            </span>
          )
        },
      },
      {
        key: 'total_cost',
        label: 'Total Cost',
        align: 'end',
        width: 110,
        render: (value, record) => {
          const isOUT = record.direction === 'OUT'
          return (
            <span className="font-monospace fw-bold text-dark pe-2">
              {isOUT ? '—' : formatAmount(value)}
            </span>
          )
        },
      },
      {
        key: 'remarks',
        label: 'Remarks',
        align: 'start',
        width: 180,
        render: (value, record) => {
          const isEditing = editingLineId === record.id
          if (isEditing) {
            return (
              <div style={{ minWidth: '160px' }}>
                <Form.Control
                  type="text"
                  size="sm"
                  value={editingData.remarks}
                  onChange={(e) => setEditingData((prev) => ({ ...prev, remarks: e.target.value }))}
                />
              </div>
            )
          }
          return value ? (
            <span className="fs-12 text-wrap text-secondary">{value}</span>
          ) : <span className="text-muted">—</span>
        },
      },
    ]
  }, [
    formatAmount,
    editingLineId,
    editingData,
    uomOptions,
    uomDropdown,
    binOptions,
    binDropdown,
    editingBatchOptions,
    batchDropdown,
    directionOptions,
    setEditingData,
  ])

  const actions = useMemo(() => {
    const actList = []

    if (isDraft && canUpdate) {
      actList.push(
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
      actList.push({
        key: 'history',
        label: 'View Line History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visibleWhen: (record) => editingLineId !== record.id,
        onClick: onLineHistory,
      })
    }

    return actList
  }, [
    isDraft,
    canUpdate,
    editingLineId,
    submittingId,
    deletingId,
    canAuditView,
    onLineHistory,
    handleSaveEdit,
    handleCancelEdit,
    handleStartEdit,
    handleDeleteClick,
  ])

  return { columns, actions }
}
