'use client'

import { useEffect, useRef } from 'react'
import { Badge, Card, CardBody, Form, InputGroup, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import RichActionDropdown from '@/components/ui/RichActionDropdown'
import { fmt } from '../../../requisition-list/utils/helper'

// ── Helpers ───────────────────────────────────────────────────────────────────
const Num = ({ v, dash = '—' }) =>
  v != null && v !== '' ? (
    <span>{Number(v).toLocaleString(undefined, { maximumFractionDigits: 4 })}</span>
  ) : (
    <span className="text-muted">{dash}</span>
  )

const TH = ({ children, align = 'start', style }) => (
  <th className={`text-${align}`} style={{ fontSize: '0.75rem', fontWeight: 600, whiteSpace: 'normal', ...style }}>
    {children}
  </th>
)

// Columns: Select, #, Type, Project Work, BOQ Item, Item, Budget Qty, Req Qty, Total Committed Qty,
// Remaining Qty on Req Date, Unit Price, Total, Remarks, Actions = 14
const COL_COUNT = 14

// ── Data row ──────────────────────────────────────────────────────────────────
const DataRow = ({
  item,
  index,
  canEdit,
  canAuditView,
  canViewRequisitionList,
  onEdit,
  onDelete,
  onHistory,
  onItemHistory,
  selected,
  canSelect,
  onToggleSelect,
  selectionMode,
}) => (
  <tr
    className={[
      selectionMode === 'summary' && !canSelect ? 'added-row' : '',
      item.is_over_budget ? 'over-budget-row' : '',
    ].filter(Boolean).join(' ')}
    title={item.is_over_budget ? `Over budget${item.over_budget_by != null ? ` by ${item.over_budget_by}` : ''}` : undefined}
    style={{ verticalAlign: 'middle' }}>
    {selectionMode && (
      <td className="text-center" style={{ width: 36 }}>
        <div className="form-check m-0 d-flex justify-content-center" title={selectionMode === 'summary' && !canSelect ? 'Already added to daily summary' : undefined}>
          <input
            type="checkbox"
            className="form-check-input"
            disabled={!canSelect}
            checked={Boolean(selected)}
            onChange={(e) => onToggleSelect?.(item, e.target.checked)}
          />
        </div>
      </td>
    )}
    <td className="text-muted ps-2" style={{ width: 36 }}>
      <small>{index}</small>
    </td>
    <td>
      <small className="text-muted">{item.item_type_display || '—'}</small>
    </td>
    <td>
      <small className="text-muted">{item.project_work_name || '—'}</small>
    </td>
    <td>
      <small className="text-muted">{item.boq_item_name || '—'}</small>
    </td>
    <td>
      <div className="d-flex gap-1 align-items-center justify-content-between">
        <div className="d-flex flex-column align-items-start gap-1">
          <span className="fw-medium d-inline-flex align-items-center" style={{ fontSize: '0.83rem' }}>
            {item.item_name || '—'}
          </span>
          {item.item_sub_category && (
            <small className="d-block text-muted" style={{ fontSize: '0.7rem' }}>
              {item.item_sub_category}
            </small>
          )}
          {item.item_category && (
            <small className="d-block text-muted" style={{ fontSize: '0.7rem' }}>
              {item.item_category}
            </small>
          )}
          {!canSelect && (
            <Badge bg="light" text="success" className="border border-success-subtle added-summary-badge" style={{ fontSize: '0.68rem', fontWeight: 600 }}>
              Added to Summary
            </Badge>
          )}
        </div>

        {canViewRequisitionList && (
          <AppButton variant="soft-info" size="sm" title="Item Requisition History" onClick={() => onItemHistory(item)}>
            <IconifyIcon icon="solar:info-circle-broken" className="fs-16" />
          </AppButton>
        )}
      </div>
    </td>
    <td className="text-end">
      <small className="text-muted">
        <Num v={item.boq_planned_quantity} />
        {item.boq_planned_quantity != null && item.unit_symbol && (
          <span className="text-muted ms-1" style={{ fontSize: '0.72rem' }}>{item.unit_symbol}</span>
        )}
      </small>
    </td>
    <td className="text-end">
      <span className={`fw-medium ${item.is_over_budget ? 'text-danger' : ''}`} style={{ fontSize: '0.83rem' }}>
        {item.requisition_quantity}
      </span>
      {item.unit_symbol && (
        <span className="text-muted ms-1" style={{ fontSize: '0.72rem' }}>{item.unit_symbol}</span>
      )}
      {item.is_over_budget && (
        <IconifyIcon
          icon="solar:danger-triangle-bold"
          className="text-danger ms-1"
          title={`Over budget${item.over_budget_by != null ? ` by ${item.over_budget_by}` : ''}`}
          style={{ fontSize: '0.9rem', verticalAlign: 'middle' }}
        />
      )}
    </td>
    <td className="text-center">
      <small className="text-muted">
        <Num v={item.total_committed_quantity_on_requisition_date} />
        {item.total_committed_quantity_on_requisition_date != null && item.unit_symbol && (
          <span className="text-muted ms-1" style={{ fontSize: '0.72rem' }}>{item.unit_symbol}</span>
        )}
      </small>
    </td>
    <td className="text-center">
      <small className="text-muted">
        <Num v={item.remaining_quantity_on_requisition_date} />
        {item.remaining_quantity_on_requisition_date != null && item.unit_symbol && (
          <span className="text-muted ms-1" style={{ fontSize: '0.72rem' }}>{item.unit_symbol}</span>
        )}
      </small>
    </td>
    <td className="text-end">
      <small>{fmt(item.unit_price)}</small>
    </td>
    <td className="text-end">
      <span className="fw-semibold">{fmt(item.line_total)}</span>
    </td>
    <td>
      <small className="text-muted">{item.requisition_remarks || '—'}</small>
    </td>
    <td>
      <div className="d-flex gap-1 justify-content-center">
        {canEdit && (
          <>
            <AppButton
              variant="soft-primary"
              size="sm"
              title="Edit"
              onClick={() => onEdit(item)}
              className="d-inline-flex align-items-center justify-content-center"
              style={{ width: 32, height: 32, padding: 0 }}>
              <IconifyIcon icon="solar:pen-2-broken" className="fs-18" />
            </AppButton>
            <AppButton
              variant="soft-danger"
              size="sm"
              title="Delete"
              onClick={() => onDelete(item)}
              className="d-inline-flex align-items-center justify-content-center"
              style={{ width: 32, height: 32, padding: 0 }}>
              <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="fs-18" />
            </AppButton>
          </>
        )}
        {canAuditView && (
          <AppButton
            variant="soft-secondary"
            size="sm"
            title="History"
            onClick={() => onHistory(item)}
            className="d-inline-flex align-items-center justify-content-center"
            style={{ width: 32, height: 32, padding: 0 }}>
            <IconifyIcon icon="solar:history-broken" className="fs-18" />
          </AppButton>
        )}
      </div>
    </td>
  </tr>
)

// ── Component ─────────────────────────────────────────────────────────────────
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
  onClearSearch,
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
}) => {
  const isEmpty = !loading && lineItems.length === 0
  const selectAllRef = useRef(null)
  const activeColCount = selectionMode ? COL_COUNT : COL_COUNT - 1

  const isPoDisabled = requisition?.can_raise_for_po?.can === false
  const poDisabledReason = requisition?.can_raise_for_po?.reason

  useEffect(() => {
    if (!selectAllRef.current) return
    selectAllRef.current.indeterminate = !allSelected && someSelected
  }, [allSelected, someSelected])

  return (
    <Card className="border">
      <CardBody>
        {/* ── Toolbar ──────────────────────────────────────────────────── */}
        <div className="d-flex justify-content-between align-items-center mb-3 gap-2 flex-wrap">
          <span className="fw-medium">
            Line Items
            <Badge bg="light" text="dark" className="border ms-2">
              {lineItems.length}
            </Badge>
          </span>

          <div className="d-flex gap-2 flex-wrap align-items-center">
            <InputGroup style={{ width: 260, maxWidth: '100%' }}>
              <InputGroup.Text className="bg-light border-end-0">
                <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
              </InputGroup.Text>
              <Form.Control
                className="border-start-0 bg-light"
                placeholder="Search by items, total, remarks…"
                value={searchText}
                onChange={(e) => onSearchChange(e.target.value)}
              />
              {searchText && (
                <AppButton variant="outline-secondary" onClick={onClearSearch}>
                  <IconifyIcon icon="solar:close-circle-broken" />
                </AppButton>
              )}
            </InputGroup>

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
                  <AppButton variant="soft-secondary" size="sm" title="Refresh budget figures from current committed quantities" onClick={onRefreshBudget} style={{ whiteSpace: 'nowrap' }}>
                    <IconifyIcon icon="solar:refresh-broken" className="fs-16 me-1" />
                    Refresh Budget
                  </AppButton>
                )}

                {canEdit && (
                  <AppButton variant="primary" size="sm" onClick={onAddItem} style={{ whiteSpace: 'nowrap' }}>
                    <IconifyIcon icon="solar:add-circle-broken" className="" />
                    Add Item
                  </AppButton>
                )}
              </>
            ) : selectionMode === 'summary' ? (
              <>
                <AppButton variant="outline-secondary" size="sm" onClick={() => setSelectionMode(null)} style={{ whiteSpace: 'nowrap' }}>
                  Cancel Selection
                </AppButton>
                <AppButton variant="primary" size="sm" onClick={onOpenSummary} disabled={selectedLineIds.length === 0} style={{ whiteSpace: 'nowrap' }}>
                  <IconifyIcon icon="solar:check-circle-broken" className="" />
                  Confirm Summary ({selectedLineIds.length})
                </AppButton>
              </>
            ) : selectionMode === 'po' ? (
              <>
                <AppButton variant="outline-secondary" size="sm" onClick={() => setSelectionMode(null)} style={{ whiteSpace: 'nowrap' }}>
                  Cancel Selection
                </AppButton>
                <AppButton variant="primary" size="sm" onClick={onOpenRaiseForPo} disabled={selectedLineIds.length === 0} style={{ whiteSpace: 'nowrap' }}>
                  <IconifyIcon icon="solar:check-circle-broken" className="" />
                  Confirm Raise for PO ({selectedLineIds.length})
                </AppButton>
              </>
            ) : null}
          </div>
        </div>

        {/* ── Table ────────────────────────────────────────────────────── */}
        <div className="table-responsive">
          <table className="table table-sm table-bordered table-hover mb-0" style={{ fontSize: '0.83rem' }}>
            <thead className="table-light">
              <tr>
                {selectionMode && (
                  <TH align="center" style={{ minWidth: 36 }}>
                    <div className="form-check m-0 d-flex justify-content-center">
                      <input
                        type="checkbox"
                        className="form-check-input"
                        ref={selectAllRef}
                        disabled={selectableCount === 0}
                        checked={selectableCount > 0 && allSelected}
                        onChange={(e) => onToggleAll?.(e.target.checked)}
                      />
                    </div>
                  </TH>
                )}
                <TH style={{ minWidth: 36 }}>#</TH>
                <TH style={{ minWidth: 110 }}>Requisition Item Type</TH>
                <TH style={{ minWidth: 140 }}>Project Work</TH>
                <TH style={{ minWidth: 150 }}>BOQ Item</TH>
                <TH style={{ minWidth: 220 }}>Item</TH>
                <TH align="end" style={{ minWidth: 80, maxWidth: 130 }}>
                  Budget Quantity
                </TH>
                <TH align="end" style={{ minWidth: 80, maxWidth: 130 }}>
                  Requisition Quantity
                </TH>
                <TH align="center" style={{ minWidth: 100, maxWidth: 120 }}>
                  Total Committed Quantity
                </TH>
                <TH align="center" style={{ minWidth: 110, maxWidth: 130 }}>
                  Remaining Quantity on Requisition Date
                </TH>
                <TH align="end" style={{ minWidth: 90 }}>
                  Unit Price
                </TH>
                <TH align="end" style={{ minWidth: 100 }}>
                  Total
                </TH>
                <TH style={{ minWidth: 130 }}>Remarks</TH>
                <TH align="center" style={{ minWidth: 110 }}>
                  Actions
                </TH>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={activeColCount} className="text-center py-4 text-muted">
                    <Spinner size="sm" className="me-2" />
                    Loading…
                  </td>
                </tr>
              ) : isEmpty ? (
                <tr>
                  <td colSpan={activeColCount} className="text-center py-5 text-muted">
                    <IconifyIcon icon="solar:box-broken" className="fs-24 d-block mx-auto mb-2 opacity-50" />
                    {searchText ? `No items match "${searchText}".` : 'No line items yet. Add an item to get started.'}
                    {canEdit && !searchText && (
                      <div className="mt-2">
                        <AppButton variant="primary" size="sm" onClick={onAddItem}>
                          <IconifyIcon icon="solar:add-circle-broken" className="" />
                          Add Item
                        </AppButton>
                      </div>
                    )}
                  </td>
                </tr>
              ) : (
                lineItems.map((item, idx) => (
                  <DataRow
                    key={item.id}
                    item={item}
                    index={idx + 1}
                    canEdit={canEdit}
                    canAuditView={canAuditView}
                    canViewRequisitionList={canViewRequisitionList}
                    onEdit={onEditItem}
                    onDelete={onDeleteItem}
                    onHistory={onViewHistory}
                    onItemHistory={onItemHistory}
                    selected={selectedLineIds.includes(item.id)}
                    canSelect={selectionMode === 'po' ? true : Boolean(item.can_add_to_summary)}
                    onToggleSelect={onToggleRow}
                    selectionMode={selectionMode}
                  />
                ))
              )}
            </tbody>

            {lineTotal != null && lineItems.length > 0 && (
              <tfoot>
                <tr className="table-light">
                  <td colSpan={selectionMode ? 11 : 10} className="text-end fw-semibold" style={{ fontSize: '0.85rem' }}>
                    Grand Total
                  </td>
                  <td className="text-end fw-semibold">{fmt(lineTotal)}</td>
                  <td colSpan={2} />
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        <style jsx global>{`
          /* Over-budget line item — tinted red so it stands out in the list */
          .over-budget-row {
            background-color: rgba(220, 53, 69, 0.07) !important;
          }
          .over-budget-row:hover {
            background-color: rgba(220, 53, 69, 0.12) !important;
          }
          /* Keep the "added to summary" dimming precedence when both apply */
          .over-budget-row.added-row {
            background-color: rgba(220, 53, 69, 0.05) !important;
          }
          /* Styling for rows already added to summary */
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
          /* Hover state for row */
          .added-row:hover {
            background-color: rgba(243, 244, 247, 0.85) !important;
          }
          /* Badge transition and visibility */
          .added-row .added-summary-badge {
            opacity: 0;
            transition: opacity 0.2s ease-in-out;
            pointer-events: none;
          }
          .added-row:hover .added-summary-badge {
            opacity: 1;
          }
        `}</style>
      </CardBody>
    </Card>
  )
}

export default LineItemsSection
