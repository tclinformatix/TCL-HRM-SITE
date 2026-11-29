'use client'

import { useMemo, useCallback } from 'react'
import Link from 'next/link'
import { Form } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { formatNumber } from '@/utils/numberFormatter'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

export const useLineItemsTable = ({
  canUpdate,
  isDraft,
  editingLineId,
  editingData,
  setEditingData,
  editingAtpLimit,
  editingHasAtpData,
  uomOptions,
  uomDropdown = {},
  sourceBinOptions,
  sourceBinDropdown = {},
  destinationBinOptions,
  destinationBinDropdown = {},
  editingBatchOptions,
  batchDropdown = {},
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
        underlineOnHover: true,
        width: 220,
        render: (_, record) => (
          <div className="text-wrap" style={{ whiteSpace: 'normal', minWidth: '180px' }}>
            <span className="fw-semibold text-dark d-block fs-12">{record.item_name}</span>
            <small className="text-muted font-monospace fs-10">{record.item_sku}</small>
          </div>
        ),
      },
      {
        key: 'quantity',
        label: 'Base Qty',
        align: 'end',
        width: 125,
        render: (value, record) => (
          <span className="font-monospace fw-semibold text-dark pe-1">
            {formatAmount(value)}
            {/* {record.base_uom_symbol && (
              <span className="badge bg-light text-secondary ms-1 fs-10 fw-normal">
                {record.base_uom_symbol}
              </span>
            )} */}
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
                  max={editingAtpLimit}
                  value={editingData.entered_quantity}
                  onChange={(e) => setEditingData((prev) => ({ ...prev, entered_quantity: e.target.value }))}
                  className="font-monospace text-end border-primary fw-medium"
                />
                {editingHasAtpData && (
                  <div className="fs-10 text-muted mt-1 text-nowrap text-end">
                    ATP: {editingAtpLimit.toFixed(3)}
                  </div>
                )}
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
        key: 'source_bin_id',
        label: 'Source Bin',
        align: 'start',
        width: 150,
        render: (value, record) => {
          const isEditing = editingLineId === record.id
          if (isEditing) {
            return (
              <div style={{ minWidth: '140px' }}>
                <UniversalSearchableDropdown
                  size="sm"
                  {...sourceBinDropdown}
                  options={sourceBinOptions}
                  value={editingData.source_bin_id}
                  onChange={(e) => setEditingData((prev) => ({ ...prev, source_bin_id: e.target.value }))}
                  placeholder="Source Bin"
                  showIcon={false}
                />
              </div>
            )
          }
          return record.source_bin_code ? (
            <div className="d-flex align-items-center gap-1">
              <IconifyIcon icon="solar:map-arrow-left-broken" className="text-muted fs-14" />
              <span className="font-monospace text-dark fs-12 fw-medium">{record.source_bin_code}</span>
            </div>
          ) : <span>—</span>
        },
      },
      {
        key: 'destination_bin_id',
        label: 'Dest Bin',
        align: 'start',
        width: 150,
        render: (value, record) => {
          const isEditing = editingLineId === record.id
          if (isEditing) {
            return (
              <div style={{ minWidth: '140px' }}>
                <UniversalSearchableDropdown
                  size="sm"
                  {...destinationBinDropdown}
                  options={destinationBinOptions}
                  value={editingData.destination_bin_id}
                  onChange={(e) => setEditingData((prev) => ({ ...prev, destination_bin_id: e.target.value }))}
                  placeholder="Dest Bin"
                  showIcon={false}
                />
              </div>
            )
          }
          return record.destination_bin_code ? (
            <div className="d-flex align-items-center gap-1">
              <IconifyIcon icon="solar:map-arrow-right-broken" className="text-muted fs-14" />
              <span className="font-monospace text-dark fs-12 fw-medium">{record.destination_bin_code}</span>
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
        width: 100,
        render: (value) => (
          <span className="font-monospace text-dark fw-medium pe-2">
            {formatAmount(value)}
          </span>
        ),
      },
      {
        key: 'total_cost',
        label: 'Total Cost',
        align: 'end',
        width: 110,
        render: (value) => (
          <span className="font-monospace fw-bold text-dark pe-2">
            {formatAmount(value)}
          </span>
        ),
      },
      {
        key: 'grn_no',
        label: 'Source GRN',
        align: 'start',
        width: 150,
        render: (value, record) => {
          // Receipt provenance derived at approval. Blank for commingled weighted-average
          // stock (untraceable by design) — never a guessed GRN.
          if (!record.grn_no) return <span className="text-muted">—</span>
          const basis = record.source_link_basis
          const basisLabel = basis === 'FIFO_LAYER' ? 'Exact' : basis === 'BATCH' ? 'Batch' : null
          const grnLabel = (
            <span className="font-monospace fw-semibold fs-12">{record.grn_no}</span>
          )
          return (
            <div className="d-flex flex-column">
              {record.grn_id ? (
                <Link
                  href={`/inventory-management/manage-meterials-received/${record.grn_id}`}
                  className="text-primary fw-semibold font-monospace fs-12"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                >
                  {record.grn_no}
                </Link>
              ) : grnLabel}
              {basisLabel && (
                <span className="badge bg-light text-secondary fs-10 fw-normal align-self-start">
                  {basisLabel}
                </span>
              )}
            </div>
          )
        },
      },
      {
        key: 'requisition_line_no',
        label: 'Requisition',
        align: 'start',
        width: 110,
        render: (value, record) => (
          record.requisition_line_no != null
            ? <span className="badge bg-info-subtle text-info fs-11 border px-2 py-1">Req · L{record.requisition_line_no}</span>
            : <span className="text-muted">—</span>
        ),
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
    editingAtpLimit,
    editingData,
    editingHasAtpData,
    uomOptions,
    uomDropdown,
    sourceBinOptions,
    sourceBinDropdown,
    destinationBinOptions,
    destinationBinDropdown,
    editingBatchOptions,
    batchDropdown,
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
