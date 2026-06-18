'use client'

import { useEffect, useRef } from 'react'
import { Badge, Card, CardBody, Form, InputGroup, Spinner, Dropdown } from 'react-bootstrap'
import AppButton from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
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

// Columns: Select, #, Type, Project Work, Item, Budget Qty, Total Committed Qty,
// Remaining Qty on Req Date, Req Qty, Unit, Unit Price, Total, Remarks, Actions = 14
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
  <tr className={selectionMode === 'summary' && !canSelect ? 'added-row' : ''} style={{ verticalAlign: 'middle' }}>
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
      <div className="d-flex gap-1 align-items-center justify-content-between">
        <div className="d-flex flex-column gap-1">
          <span className="fw-medium d-inline-flex align-items-center" style={{ fontSize: '0.83rem' }}>
            {item.item_name || '—'}
            {!canSelect && (
              <Badge bg="light" text="success" className="border border-success-subtle ms-2 added-summary-badge" style={{ fontSize: '0.68rem', fontWeight: 600 }}>
                Added to Summary
              </Badge>
            )}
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
      </small>
    </td>
    <td className="text-end">
      <span className="fw-medium" style={{ fontSize: '0.83rem' }}>
        {item.requisition_quantity}
      </span>
    </td>
    <td className="text-center">
      <small className="text-muted">
        <Num v={item.total_committed_quantity_on_requisition_date} />
      </small>
    </td>
    <td className="text-center">
      <small className="text-muted">
        <Num v={item.remaining_quantity_on_requisition_date} />
      </small>
    </td>
    <td>
      <small className="text-muted">{item.unit_name || '—'}</small>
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
                placeholder="Search items…"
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
                {(canShowAddToSummary || canShowRaiseForPo) && (
                  <Dropdown>
                    <Dropdown.Toggle variant="outline-primary" size="sm" id="requisition-actions-dropdown" className="arrow-none">
                      <IconifyIcon icon="solar:settings-broken" className="" />
                      Actions
                    </Dropdown.Toggle>
                    <Dropdown.Menu className="border-0 shadow-lg p-2" align="end" style={{ minWidth: '320px' }}>
                      {canShowAddToSummary && (
                        <Dropdown.Item 
                          onClick={() => setSelectionMode('summary')}
                          className="d-flex align-items-start rounded-2 py-2 px-3 mb-1"
                        >
                          <div className="d-flex align-items-center justify-content-center bg-primary-subtle rounded-circle me-3 mt-0.5" style={{ width: '32px', height: '32px', flexShrink: 0 }}>
                            <IconifyIcon icon="solar:add-circle-broken" className="text-primary fs-18" />
                          </div>
                          <div className="d-flex flex-column text-start">
                            <span className="fw-semibold text-dark fs-14">Add to Summary</span>
                            <small className="text-muted fs-11 mt-0.5">Send selected items to the daily summary log</small>
                          </div>
                        </Dropdown.Item>
                      )}
                      {canShowRaiseForPo && isPoDisabled ? (
                        <div 
                          title={poDisabledReason} 
                          className="d-flex align-items-start rounded-2 py-2 px-3 w-100 mb-1"
                          style={{ cursor: 'not-allowed', userSelect: 'none', opacity: 0.55 }}
                        >
                          <div className="d-flex align-items-center justify-content-center bg-secondary-subtle rounded-circle me-3 mt-0.5" style={{ width: '32px', height: '32px', flexShrink: 0 }}>
                            <IconifyIcon icon="solar:cart-large-bold-duotone" className="text-secondary fs-18" />
                          </div>
                          <div className="d-flex flex-column text-start">
                            <span className="fw-semibold text-muted fs-14">Raise for PO</span>
                            <small className="text-muted fs-11 mt-0.5">Convert selected items into a PO request</small>
                          </div>
                        </div>
                      ) : canShowRaiseForPo ? (
                        <Dropdown.Item 
                          onClick={() => setSelectionMode('po')}
                          className="d-flex align-items-start rounded-2 py-2 px-3"
                        >
                          <div className="d-flex align-items-center justify-content-center bg-success-subtle rounded-circle me-3 mt-0.5" style={{ width: '32px', height: '32px', flexShrink: 0 }}>
                            <IconifyIcon icon="solar:cart-large-bold-duotone" className="text-success fs-18" />
                          </div>
                          <div className="d-flex flex-column text-start">
                            <span className="fw-semibold text-dark fs-14">Raise for PO</span>
                            <small className="text-muted fs-11 mt-0.5">Convert selected items into a PO request</small>
                          </div>
                        </Dropdown.Item>
                      ) : null}
                    </Dropdown.Menu>
                  </Dropdown>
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
                <TH style={{ minWidth: 110 }}>Type</TH>
                <TH style={{ minWidth: 140 }}>Project Work</TH>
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
                <TH style={{ minWidth: 70 }}>Unit</TH>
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
