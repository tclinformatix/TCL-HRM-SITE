'use client'

import { useEffect, useMemo, useRef } from 'react'
import { Badge } from 'react-bootstrap'
import {
  AppButton,
  DocumentTotalsCard,
  IconifyIcon,
  RichActionDropdown,
  SmartTableSection,
  sumMoney,
} from '@/core'
import { fmt } from '../../../requisition-list/utils/helper'

const Num = ({ v, dash = '—' }) =>
  v != null && v !== '' ? (
    <span>{Number(v).toLocaleString(undefined, { maximumFractionDigits: 4 })}</span>
  ) : (
    <span className="text-muted">{dash}</span>
  )

const LineItemsSection = ({
  requisition,
  lineItems = [],
  lineTotal,
  loading,
  canEdit,
  canAuditView,
  canViewRequisitionList,
  selectedLineIds = [],
  allSelected = false,
  someSelected = false,
  selectableCount = 0,
  onToggleAll,
  onToggleRow,
  onOpenSummary,
  onOpenRaiseForPo,
  searchText,
  onSearchChange,
  onAddItem,
  onEditItem,
  onDeleteItem,
  onViewHistory,
  onItemHistory,
  selectionMode = null,
  setSelectionMode,
  canShowAddToSummary = false,
  canShowRaiseForPo = false,
  onRefreshBudget,
  canRefreshBudget = false,
  canAdjustQuantities = false,
  onAdjustQuantities,
  adjustmentCount = 0,
  onViewAdjustments,
}) => {
  const selectAllRef = useRef(null)
  const isPoDisabled = requisition?.can_raise_for_po?.can === false
  const poDisabledReason = requisition?.can_raise_for_po?.reason

  useEffect(() => {
    if (!selectAllRef.current) return
    selectAllRef.current.indeterminate = !allSelected && someSelected
  }, [allSelected, someSelected])

  const columns = [
    ...(selectionMode ? [{
      key: 'checkbox',
      label: (
        <div className="form-check m-0 d-flex justify-content-center">
          <input
            type="checkbox"
            className="form-check-input"
            ref={selectAllRef}
            disabled={selectableCount === 0}
            checked={selectableCount > 0 && allSelected}
            onChange={(event) => onToggleAll?.(event.target.checked)}
          />
        </div>
      ),
      width: 36,
      align: 'center',
      render: (_, item) => {
        const canSelect = selectionMode === 'po' || Boolean(item.can_add_to_summary)
        return (
          <div
            className="form-check m-0 d-flex justify-content-center"
            title={selectionMode === 'summary' && !canSelect ? 'Already added to daily summary' : undefined}
          >
            <input
              type="checkbox"
              className="form-check-input"
              disabled={!canSelect}
              checked={selectedLineIds.includes(item.id)}
              onChange={(event) => onToggleRow?.(item, event.target.checked)}
            />
          </div>
        )
      },
    }] : []),
    {
      key: 'item_type_display',
      label: 'Requisition Item Type',
      width: 110,
      whiteSpace: 'normal',
      render: (value) => <small className="text-muted">{value || '—'}</small>,
    },
    {
      key: 'project_work_name',
      label: 'Project Work',
      width: 140,
      whiteSpace: 'normal',
      render: (value) => <small className="text-muted">{value || '—'}</small>,
    },
    {
      key: 'boq_item_name',
      label: 'BOQ Item',
      width: 150,
      whiteSpace: 'normal',
      render: (value) => <small className="text-muted">{value || '—'}</small>,
    },
    {
      key: 'item_name',
      label: 'Item',
      width: 300,
      whiteSpace: 'normal',
      render: (value, item) => (
        <div className="d-flex gap-1 align-items-center justify-content-between" style={{minWidth: 220}}>
          <div className="d-flex flex-column align-items-start gap-1">
            <span className="fw-medium d-inline-flex align-items-center" style={{ fontSize: '0.83rem' }}>
              {value || '—'}
            </span>
            {item.item_sub_category && <small className="d-block text-muted fs-11">{item.item_sub_category}</small>}
            {item.item_category && <small className="d-block text-muted fs-11">{item.item_category}</small>}
            {selectionMode && selectionMode === 'summary' && !item.can_add_to_summary && (
              <Badge
                bg="light"
                text="success"
                className="border border-success-subtle added-summary-badge fs-11 fw-semibold"
              >
                Added to Summary
              </Badge>
            )}
          </div>
          {canViewRequisitionList && (
            <AppButton
              variant="soft-info"
              size="sm"
              title="Item Requisition History"
              onClick={() => onItemHistory(item)}
            >
              <IconifyIcon icon="solar:info-circle-broken" className="fs-16" />
            </AppButton>
          )}
        </div>
      ),
    },
    // Quantity columns are kept narrow to leave room for Remarks and Actions. Their headers
    // wrap (headerWhiteSpace) — without that, TableView's nowrap header style would let the
    // label set the column's minimum width and ignore `width` entirely.
    //
    // Each width is sized so its header lands on exactly two lines: the widest of the two
    // wrapped lines has to fit in `width` minus 8px of table-sm cell padding. The comment
    // above each one records the intended break.
    {
      key: 'boq_planned_quantity',
      label: 'Budget Quantity',
      align: 'end',
      // "Budget" / "Quantity"
      width: 80,
      headerWhiteSpace: 'normal',
      render: (value, item) => (
        <small className="text-muted">
          <Num v={value} />
          {value != null && item.unit_symbol && <span className="ms-1 fs-11">{item.unit_symbol}</span>}
        </small>
      ),
    },
    {
      key: 'requisition_quantity',
      label: 'Requisition Quantity',
      align: 'end',
      // "Requisition" / "Quantity"
      width: 95,
      headerWhiteSpace: 'normal',
      render: (value, item) => (
        <span className={`fw-medium ${item.is_over_budget ? 'text-danger' : ''}`}>
          {value}
          {item.unit_symbol && <span className="text-muted ms-1 fs-11">{item.unit_symbol}</span>}
          {item.is_over_budget && (
            <IconifyIcon
              icon="solar:danger-triangle-bold"
              className="text-danger ms-1"
              title={`Over budget${item.over_budget_by != null ? ` by ${item.over_budget_by}` : ''}`}
            />
          )}
          {/* Set only once a signatory changed the quantity this round. */}
          {item.requested_quantity != null && Number(item.requested_quantity) !== Number(value) && (
            <small className="d-block text-warning fw-normal fs-11" title="Adjusted by a signatory during approval">
              of <Num v={item.requested_quantity} /> requested
            </small>
          )}
        </span>
      ),
    },
    {
      key: 'total_committed_quantity_on_requisition_date',
      label: 'Total Committed Quantity',
      align: 'center',
      // "Total Committed" / "Quantity"
      width: 120,
      whiteSpace: 'normal',
      headerWhiteSpace: 'normal',
      render: (value, item) => (
        <small className="text-muted">
          <Num v={value} />
          {value != null && item.unit_symbol && <span className="ms-1 fs-11">{item.unit_symbol}</span>}
        </small>
      ),
    },
    {
      key: 'remaining_quantity_on_requisition_date',
      label: 'Remaining Quantity on Requisition Date',
      align: 'center',
      // "Remaining Quantity" / "on Requisition Date"
      width: 145,
      whiteSpace: 'normal',
      headerWhiteSpace: 'normal',
      render: (value, item) => (
        <small className="text-muted">
          <Num v={value} />
          {value != null && item.unit_symbol && <span className="ms-1 fs-11">{item.unit_symbol}</span>}
        </small>
      ),
    },
    {
      key: 'unit_price',
      label: 'Unit Price',
      align: 'end',
      width: 90,
      render: (value) => <small>{fmt(value)}</small>,
    },
    {
      key: 'line_total',
      label: 'Total',
      align: 'end',
      width: 100,
      render: (value) => <span className="fw-semibold">{fmt(value)}</span>,
    },
    {
      key: 'requisition_remarks',
      label: 'Remarks',
      width: 260,
      whiteSpace: 'normal',
      render: (value) => <small className="text-muted">{value || '—'}</small>,
    },
  ]

  const actions = [
    {
      key: 'edit',
      visible: canEdit,
      onClick: onEditItem,
    },
    {
      key: 'delete',
      visible: canEdit,
      onClick: onDeleteItem,
    },
    {
      key: 'history',
      visible: canAuditView,
      onClick: onViewHistory,
    },
  ]

  // Derive the Grand Total spans from the column list rather than hardcoding them, so adding
  // or reordering a column can no longer silently misalign the footer.
  const lineTotalIndex = columns.findIndex((c) => c.key === 'line_total')
  const footerCells = lineTotal != null && lineItems.length > 0 ? [
    {
      // +1 for the serial column rendered by showSerial.
      colSpan: lineTotalIndex + 1,
      content: 'Grand Total',
      align: 'end',
      className: 'fw-semibold fs-14',
    },
    {
      content: fmt(lineTotal),
      align: 'end',
      className: 'fw-semibold',
    },
    {
      // Everything after line_total, plus the trailing actions column.
      colSpan: columns.length - lineTotalIndex,
      content: '',
    },
  ] : null

  const searchActions = (
    <>
      {selectionMode === null ? (
        <>
          <RichActionDropdown
            items={[
              {
                label: 'Add to Summary',
                subtitle: 'Send selected items to the daily summary log',
                icon: 'solar:add-circle-broken',
                iconVariant: 'primary',
                onClick: () => setSelectionMode('summary'),
                visible: canShowAddToSummary,
              },
              {
                label: 'Raise for PO',
                subtitle: 'Convert selected items into a PO request',
                icon: 'solar:cart-large-bold-duotone',
                iconVariant: 'success',
                onClick: () => setSelectionMode('po'),
                visible: canShowRaiseForPo,
                disabled: isPoDisabled,
                disabledReason: poDisabledReason,
              },
            ]}
          />
          {canRefreshBudget && (
            <AppButton
              variant="soft-secondary"
              size="sm"
              title="Refresh budget figures from current committed quantities"
              onClick={onRefreshBudget}
              className="text-nowrap"
            >
              <IconifyIcon icon="solar:refresh-broken" className="fs-16 me-1" />
              Refresh Budget
            </AppButton>
          )}
          {adjustmentCount > 0 && (
            <AppButton
              variant="soft-secondary"
              size="sm"
              title="Quantity changes made by signatories"
              onClick={onViewAdjustments}
              className="text-nowrap"
            >
              <IconifyIcon icon="solar:history-broken" className="fs-16 me-1" />
              Adjustments ({adjustmentCount})
            </AppButton>
          )}
          {canAdjustQuantities && (
            <AppButton
              variant="soft-warning"
              size="sm"
              title="Lower line quantities before approving"
              onClick={onAdjustQuantities}
              className="text-nowrap"
            >
              <IconifyIcon icon="solar:tuning-square-2-broken" className="fs-16 me-1" />
              Adjust Quantities
            </AppButton>
          )}
          {canEdit && (
            <AppButton variant="primary" size="sm" onClick={onAddItem} className="text-nowrap">
              <IconifyIcon icon="solar:add-circle-broken" />
              Add Item
            </AppButton>
          )}
        </>
      ) : (
        <>
          <AppButton variant="outline-secondary" size="sm" onClick={() => setSelectionMode(null)} className="text-nowrap">
            Cancel Selection
          </AppButton>
          <AppButton
            variant="primary"
            size="sm"
            onClick={selectionMode === 'summary' ? onOpenSummary : onOpenRaiseForPo}
            disabled={selectedLineIds.length === 0}
            className="text-nowrap"
          >
            <IconifyIcon icon="solar:check-circle-broken" />
            {selectionMode === 'summary' ? 'Confirm Summary' : 'Confirm Raise for PO'} ({selectedLineIds.length})
          </AppButton>
        </>
      )}
    </>
  )

  const rowClassName = (item) => [
    'entity-list-row',
    selectionMode === 'summary' && !item.can_add_to_summary ? 'added-row' : '',
    item.is_over_budget ? 'over-budget-row' : '',
  ].filter(Boolean).join(' ')

  const computedLineTotal = useMemo(() => {
    if (lineTotal != null) return lineTotal
    return sumMoney(lineItems, 2, (li) => li?.line_total ?? 0)
  }, [lineTotal, lineItems])

  return (
    <>
      <SmartTableSection
        data={lineItems}
        columns={columns}
        actions={actions}
        company={requisition?.company || requisition?.company_id || 'details'}
        label="Line Items"
        searchText={searchText}
        onSearchChange={onSearchChange}
        searchPlaceholder="Search by items, total, remarks…"
        searchWidth={260}
        searchActions={searchActions}
        tableLoading={loading}
        showSerial
        bordered
        footerCells={footerCells}
        rowClassName={rowClassName}
        emptyText={searchText ? `No items match "${searchText}".` : 'No line items yet. Add an item to get started.'}
        emptyAction={canEdit && !searchText ? {
          label: 'Add Item',
          icon: 'solar:add-circle-broken',
          onClick: onAddItem,
        } : null}
      />

      {lineItems.length > 0 && (
        <div className="mt-2">
          <DocumentTotalsCard
            compact
            totals={{ subtotal: computedLineTotal, grandTotal: computedLineTotal }}
            decimals={2}
            subtotalLabel="Requisition Lines Subtotal"
            totalLabel="Grand Total"
          />
        </div>
      )}

      <style jsx global>{`
        .over-budget-row {
          background-color: rgba(220, 53, 69, 0.07) !important;
        }
        .over-budget-row:hover {
          background-color: rgba(220, 53, 69, 0.12) !important;
        }
        .over-budget-row.added-row {
          background-color: rgba(220, 53, 69, 0.05) !important;
        }
        .added-row {
          background-color: rgba(248, 249, 250, 0.45) !important;
          transition: all 0.2s ease-in-out;
        }
        .added-row td {
          color: #8c95a0 !important;
        }
        .added-row .form-check-input {
          opacity: 0.4;
          cursor: not-allowed;
        }
        .added-row:hover {
          background-color: rgba(243, 244, 247, 0.85) !important;
        }
        .added-row .added-summary-badge {
          opacity: 0;
          transition: opacity 0.2s ease-in-out;
          pointer-events: none;
        }
        .added-row:hover .added-summary-badge {
          opacity: 1;
        }
      `}</style>
    </>
  )
}

export default LineItemsSection
