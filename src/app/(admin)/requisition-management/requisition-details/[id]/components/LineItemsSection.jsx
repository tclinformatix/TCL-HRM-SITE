'use client'

import { useEffect, useMemo, useRef } from 'react'
import {
  AppButton,
  DocumentTotalsCard,
  IconifyIcon,
  RichActionDropdown,
  SmartTableSection,
  sumMoney,
} from '@/core'
import { fmt } from '../../../requisition-list/utils/helper'
import { useRequisitionLineItemsTableConfig } from '../hooks/useRequisitionLineItemsTableConfig'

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

  const { columns, actions } = useRequisitionLineItemsTableConfig({
    selectionMode,
    selectAllRef,
    selectableCount,
    allSelected,
    selectedLineIds,
    onToggleAll,
    onToggleRow,
    canViewRequisitionList,
    onItemHistory,
    canEdit,
    canAuditView,
    onEditItem,
    onDeleteItem,
    onViewHistory,
  })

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
