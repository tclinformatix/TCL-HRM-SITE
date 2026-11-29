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
  editingAtpLimit,
  editingHasAtpData,
  uomOptions,
  uomDropdown = {},
  binOptions,
  binDropdown = {},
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
        width: 220,
        render: (_, record) => {
          const hasCategory = record.item_category || record.item_sub_category
          return (
            <div className="text-wrap" style={{ whiteSpace: 'normal', minWidth: '180px' }}>
              <span className="fw-semibold text-dark d-block fs-12">{record.item_name}</span>
              {hasCategory && (
                <span className="text-muted d-block fs-10">
                  {record.item_category || '—'}
                  {record.item_sub_category ? (
                    <>
                      {' '}
                      <IconifyIcon icon="solar:alt-arrow-right-linear" className="fs-10" />
                      {' '}
                      {record.item_sub_category}
                    </>
                  ) : null}
                </span>
              )}
              <small className="text-muted font-monospace fs-10">{record.item_sku}</small>
            </div>
          )
        },
      },
      {
        key: 'quantity',
        label: 'Base Qty',
        align: 'end',
        width: 125,
        render: (value, record) => (
          <span className="font-monospace fw-semibold text-dark pe-1">
            {formatAmount(value)}
            {record.base_uom_symbol && (
              <span className="badge bg-light text-secondary ms-1 fs-10 fw-normal">
                {record.base_uom_symbol}
              </span>
            )}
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
        key: 'serial_numbers',
        label: 'Serials',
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
                  value={editingData.serial_numbers}
                  onChange={(e) => setEditingData((prev) => ({ ...prev, serial_numbers: e.target.value }))}
                  placeholder="Comma-separated SNs"
                />
              </div>
            )
          }
          return (
            <span className="text-wrap fs-11 text-secondary">
              {Array.isArray(value) && value.length > 0 ? value.join(', ') : '—'}
            </span>
          )
        },
      },
      {
        // Which receipt supplied the stock this line consumed, and how we know.
        // Commingled weighted-average stock has no answer — shown as a muted dash with
        // an explanation rather than a misleading GRN number.
        key: 'grn_no',
        label: 'Source Receipt',
        align: 'start',
        width: 190,
        render: (value, record) => {
          const basis = record.source_link_basis
          const sources = Array.isArray(record.sources) ? record.sources : []

          if (!value) {
            return (
              <span
                className="text-muted fs-12"
                title={
                  basis === 'UNTRACEABLE'
                    ? 'This item is valued at weighted average and is not batch-tracked, so stock from different receipts is commingled — the source receipt cannot be determined.'
                    : 'Not yet determined; set when the issue is approved.'
                }
              >
                —
              </span>
            )
          }

          const badgeVariant =
            basis === 'EXPLICIT' ? 'success'
              : basis === 'FIFO_LAYER' ? 'info'
                : basis === 'BATCH' ? 'primary'
                  : 'light'

          return (
            <div className="d-flex flex-column" style={{ minWidth: '190px' }}>
              <span className="font-monospace text-dark fw-medium">
                {value}
                {record.grn_line_no ? ` · L${record.grn_line_no}` : ''}
              </span>
              <span className="d-flex align-items-center gap-1 mt-1">
                <Badge bg={badgeVariant} className="fw-normal fs-10">
                  {record.source_link_basis_display || basis}
                </Badge>
                {/* One line can draw on several receipts (a FIFO withdrawal spanning
                    two GRNs); the header shows the dominant one. */}
                {sources.length > 1 && (
                  <span
                    className="text-muted fs-10"
                    title={sources
                      .map((s) => `${s.grn_no || '—'}: ${s.quantity}`)
                      .join('\n')}
                  >
                    +{sources.length - 1} more
                  </span>
                )}
              </span>
              {record.po_no && (
                <small className="text-muted font-monospace fs-11">{record.po_no}</small>
              )}
            </div>
          )
        },
      },
      {
        key: 'unit_cost',
        label: 'Unit Cost',
        align: 'end',
        width: 110,
        // Real cost is locked at approval; a draft line shows the live moving-average as an
        // indicative preview (muted, prefixed ~) instead of a bare 0.
        render: (value, record) => {
          if (Number(value) > 0) {
            return <span className="font-monospace text-dark fw-medium pe-2">{formatAmount(value)}</span>
          }
          if (record.indicative_unit_cost != null) {
            return (
              <span
                className="font-monospace text-muted fst-italic pe-2"
                title="Indicative — live moving-average cost; the final cost is set when the issue is approved."
              >
                ~{formatAmount(record.indicative_unit_cost)}
              </span>
            )
          }
          return <span className="font-monospace text-dark fw-medium pe-2">{formatAmount(value)}</span>
        },
      },
      {
        key: 'total_cost',
        label: 'Total Cost',
        align: 'end',
        width: 120,
        render: (value, record) => {
          if (Number(value) > 0) {
            return <span className="font-monospace fw-bold text-dark pe-2">{formatAmount(value)}</span>
          }
          if (record.indicative_total_cost != null) {
            return (
              <span
                className="font-monospace text-muted fst-italic pe-2"
                title="Indicative — based on the live moving-average cost; finalised at approval."
              >
                ~{formatAmount(record.indicative_total_cost)}
              </span>
            )
          }
          return <span className="font-monospace fw-bold text-dark pe-2">{formatAmount(value)}</span>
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
    editingAtpLimit,
    editingData,
    editingHasAtpData,
    uomOptions,
    uomDropdown,
    binOptions,
    binDropdown,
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
