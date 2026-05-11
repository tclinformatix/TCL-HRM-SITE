'use client'

import { Badge, Button, Card, CardBody, Form, InputGroup, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { fmt } from '../../../requisition-list/utils/helper'
import LineItemFormRow from './LineItemFormRow'

// ── Helpers ───────────────────────────────────────────────────────────────────
const Num = ({ v, dash = '—' }) =>
  v != null && v !== '' ? (
    <span>{Number(v).toLocaleString(undefined, { maximumFractionDigits: 4 })}</span>
  ) : (
    <span className="text-muted">{dash}</span>
  )

const TH = ({ children, align = 'start', style }) => (
  <th
    className={`text-${align} text-nowrap`}
    style={{ fontSize: '0.75rem', fontWeight: 600, ...style }}>
    {children}
  </th>
)

// ── Data row for an existing saved line item ───────────────────────────────────
const DataRow = ({ item, index, canEdit, canAuditView, onEdit, onDelete, onHistory }) => (
  <tr style={{ verticalAlign: 'middle' }}>
    <td className="text-muted ps-2" style={{ width: 36 }}>
      <small>{index}</small>
    </td>
    <td>
      <small className="text-muted">{item.item_type_display || '—'}</small>
    </td>
    <td>
      <span className="fw-medium" style={{ fontSize: '0.83rem' }}>{item.item_name || '—'}</span>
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
    </td>
    <td>
      <small className="text-muted">{item.project_work_name || '—'}</small>
    </td>
    <td className="text-end">
      <small className="text-muted"><Num v={item.boq_planned_quantity} /></small>
    </td>
    <td className="text-center">
      <small
        className={
          item.available_quantity != null && Number(item.available_quantity) <= 0
            ? 'text-danger fw-medium'
            : 'text-muted'
        }>
        <Num v={item.available_quantity} />
      </small>
    </td>
    <td className="text-center">
      <small className="text-muted">
        <Num v={item.remaining_quantity_on_requisition_date} />
      </small>
    </td>
    <td className="text-center">
      <small className="text-muted">
        <Num v={item.total_consumed_quantity_on_requisition_date} />
      </small>
    </td>
    <td>
      <small className="text-muted">{item.requisition_remarks || '—'}</small>
    </td>
    <td className="text-end">
      <span className="fw-medium" style={{ fontSize: '0.83rem' }}>
        {item.requisition_quantity}
      </span>
    </td>
    <td>
      <small className="text-muted">{item.unit_symbol || '—'}</small>
    </td>
    <td className="text-end">
      <small>{fmt(item.unit_price)}</small>
    </td>
    <td className="text-end">
      <span className="fw-semibold">{fmt(item.line_total)}</span>
    </td>
    <td>
      <div className="d-flex gap-1 justify-content-center">
        {canEdit && (
          <>
            <Button
              variant="soft-primary"
              size="sm"
              title="Edit"
              onClick={() => onEdit(item)}
              style={{ width: 26, height: 26, padding: 0 }}>
              <IconifyIcon icon="solar:pen-2-broken" className="fs-14" />
            </Button>
            <Button
              variant="soft-danger"
              size="sm"
              title="Delete"
              onClick={() => onDelete(item)}
              style={{ width: 26, height: 26, padding: 0 }}>
              <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="fs-14" />
            </Button>
          </>
        )}
        {canAuditView && (
          <Button
            variant="soft-secondary"
            size="sm"
            title="History"
            onClick={() => onHistory(item)}
            style={{ width: 26, height: 26, padding: 0 }}>
            <IconifyIcon icon="solar:history-broken" className="fs-14" />
          </Button>
        )}
      </div>
    </td>
  </tr>
)

// Total column count: #, Type, Item, Work Name, BOQ Qty, Available, Remaining,
// Consumed, Remarks, Req Qty, Unit, Unit Price, Total, Actions = 14
const COL_COUNT = 14

// ── Component ─────────────────────────────────────────────────────────────────
const LineItemsSection = ({
  lineItems = [],
  lineTotal,
  loading,
  canEdit,
  canAuditView,
  searchText,
  onSearchChange,
  onClearSearch,
  onAddItem,
  onEditItem,
  onDeleteItem,
  onViewHistory,
  // Inline form-row props
  pendingRows = [],
  requisition = null,
  projectWorks = [],
  uoms = [],
  onSaveInlineRow,
  onCancelInlineRow,
}) => {
  const isEmpty = !loading && lineItems.length === 0 && pendingRows.length === 0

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
                <Button variant="outline-secondary" onClick={onClearSearch}>
                  <IconifyIcon icon="solar:close-circle-broken" />
                </Button>
              )}
            </InputGroup>

            {canEdit && (
              <Button
                variant="primary"
                size="sm"
                onClick={onAddItem}
                style={{ whiteSpace: 'nowrap' }}>
                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                Add Item
              </Button>
            )}
          </div>
        </div>

        {/* ── Table ────────────────────────────────────────────────────── */}
        <div className="table-responsive">
          <table
            className="table table-sm table-bordered table-hover mb-0"
            style={{ fontSize: '0.83rem' }}>
            <thead className="table-light">
              <tr>
                <TH style={{ width: 36 }}>#</TH>
                <TH style={{ minWidth: 120 }}>Type</TH>
                <TH style={{ minWidth: 200 }}>Item</TH>
                <TH style={{ minWidth: 140 }}>Work Name</TH>
                <TH align="end" style={{ minWidth: 80 }}>BOQ Qty</TH>
                <TH align="center" style={{ minWidth: 80 }}>Available</TH>
                <TH align="center" style={{ minWidth: 80 }}>Remaining</TH>
                <TH align="center" style={{ minWidth: 80 }}>Consumed</TH>
                <TH style={{ minWidth: 140 }}>Remarks</TH>
                <TH align="end" style={{ minWidth: 90 }}>Req Qty</TH>
                <TH style={{ minWidth: 80 }}>Unit</TH>
                <TH align="end" style={{ minWidth: 90 }}>Unit Price</TH>
                <TH align="end" style={{ minWidth: 100 }}>Total</TH>
                <TH align="center" style={{ minWidth: 110 }}>Actions</TH>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={COL_COUNT} className="text-center py-4 text-muted">
                    <Spinner size="sm" className="me-2" />
                    Loading…
                  </td>
                </tr>
              ) : isEmpty ? (
                <tr>
                  <td colSpan={COL_COUNT} className="text-center py-5 text-muted">
                    <IconifyIcon
                      icon="solar:box-broken"
                      className="fs-24 d-block mx-auto mb-2 opacity-50"
                    />
                    {searchText
                      ? `No items match "${searchText}".`
                      : 'No line items yet. Add an item to get started.'}
                    {canEdit && !searchText && (
                      <div className="mt-2">
                        <Button variant="primary" size="sm" onClick={onAddItem}>
                          <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                          Add Item
                        </Button>
                      </div>
                    )}
                  </td>
                </tr>
              ) : (
                <>
                  {lineItems.map((item, idx) => (
                    <DataRow
                      key={item.id}
                      item={item}
                      index={idx + 1}
                      canEdit={canEdit}
                      canAuditView={canAuditView}
                      onEdit={onEditItem}
                      onDelete={onDeleteItem}
                      onHistory={onViewHistory}
                    />
                  ))}
                  {pendingRows.map((pr) => (
                    <LineItemFormRow
                      key={pr.key}
                      rowKey={pr.key}
                      requisition={requisition}
                      projectWorks={projectWorks}
                      uoms={uoms}
                      onSave={(payload) => onSaveInlineRow(pr.key, payload)}
                      onCancel={() => onCancelInlineRow(pr.key)}
                      submitting={pr.submitting}
                    />
                  ))}
                </>
              )}
            </tbody>

            {lineTotal != null && (
              <tfoot>
                <tr className="table-light">
                  <td
                    colSpan={12}
                    className="text-end fw-semibold"
                    style={{ fontSize: '0.85rem' }}>
                    Grand Total
                  </td>
                  <td className="text-end fw-semibold">{fmt(lineTotal)}</td>
                  <td />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </CardBody>
    </Card>
  )
}

export default LineItemsSection
