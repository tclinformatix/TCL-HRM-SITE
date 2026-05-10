import { Badge, Button, Card, CardBody, Form, InputGroup } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TableView from '@/components/TableView'
import { fmt } from '../../../requisition-list/utils/helper'

// ─── Status colour maps ───────────────────────────────────────────────────────
const ORDER_COLORS = {
  NOT_ORDERED:       'secondary',
  PARTIALLY_ORDERED: 'warning',
  FULLY_ORDERED:     'success',
}

const RECEIVE_COLORS = {
  NOT_RECEIVED:       'secondary',
  PARTIALLY_RECEIVED: 'warning',
  FULLY_RECEIVED:     'success',
}

// ─── Column definitions ───────────────────────────────────────────────────────
const COLUMNS = [
  {
    key: 'item_name',
    label: 'Item',
    render: (v, r) => (
      <span>
        <span className="fw-medium">{v || '—'}</span>
        {r.item_sub_category && (
          <small className="d-block text-muted" style={{ fontSize: '0.7rem' }}>
            {r.item_sub_category},
          </small>
        )}
        {r.item_category && (
          <small className="d-block text-muted" style={{ fontSize: '0.7rem' }}>
            {r.item_category}
          </small>
        )}
      </span>
    ),
  },
  {
    key: 'item_type_display',
    label: 'Type',
    render: (v) => <small className="text-muted">{v || '—'}</small>,
  },
  {
    key: 'project_work_name',
    label: 'Work Name',
    render: (v) => <small className="text-muted">{v || '—'}</small>,
  },
  {
    key:'requisition_remarks',
    label:'Remarks',
    render: (v) => <small className="text-muted">{v || '—'}</small>,
  },
  {
    key: 'requisition_quantity',
    label: 'Requisition  Qty / Unit',
    align: 'end',
    render: (v, r) => (
      <span className="text-nowrap">
        <span className="fw-medium">{v}</span>
        <small className="text-muted ms-1">{r.unit_symbol}</small>
      </span>
    ),
  },
  {
    key: 'unit_price',
    label: 'Unit Price',
    align: 'end',
    render: (v) => <small>{fmt(v)}</small>,
  },
  {
    key: 'line_total',
    label: 'Total',
    align: 'end',
    render: (v) => <span className="fw-semibold">{fmt(v)}</span>,
  },
  {
    key: 'available_quantity',
    label: 'Available',
    align: 'center',
    render: (v) => (
      <small className={v != null && Number(v) <= 0 ? 'text-danger fw-medium' : 'text-muted'}>
        {v != null ? v : '—'}
      </small>
    ),
  },
  {
    key: 'order_status',
    label: 'Ordered',
    align: 'center',
    render: (v, r) => (
      <Badge bg={ORDER_COLORS[v] ?? 'secondary'} style={{ fontSize: '0.7rem' }}>
        {r.order_status_display || v}
      </Badge>
    ),
  },
  {
    key: 'receive_status',
    label: 'Received',
    align: 'center',
    render: (v, r) => (
      <Badge bg={RECEIVE_COLORS[v] ?? 'secondary'} style={{ fontSize: '0.7rem' }}>
        {r.receive_status_display || v}
      </Badge>
    ),
  },
]

// ─── Component ────────────────────────────────────────────────────────────────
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
}) => {
  const actions = [
    ...(canEdit
      ? [
          {
            key: 'edit',
            label: 'Edit',
            icon: 'solar:pen-2-broken',
            variant: 'soft-primary',
            onClick: onEditItem,
          },
          {
            key: 'delete',
            label: 'Delete',
            icon: 'solar:trash-bin-minimalistic-broken',
            variant: 'soft-danger',
            onClick: onDeleteItem,
          },
        ]
      : []),
    ...(canAuditView
      ? [
          {
            key: 'history',
            label: 'History',
            icon: 'solar:history-broken',
            variant: 'soft-secondary',
            onClick: onViewHistory,
          },
        ]
      : []),
  ]

  // Footer: # + Item + Type + Work Name + Qty/Unit + Unit Price = 6 cols before Total
  // Then Total col, then Available + Ordered + Received (3) + optional Actions col
  const footerCells = lineTotal != null
    ? [
        {
          content: <span className="text-muted fw-medium fw-bold" style={{ fontSize: '1.0rem', letterSpacing: '0.05em' }}>Grand Total</span>,
          colSpan: 7,
          align: 'end',
        },
        {
          content: <span className="fw-semibold">{fmt(lineTotal)}</span>,
          align: 'end',
        },
        {
          content: null,
          colSpan: 3 + (actions.length > 0 ? 1 : 0),
        },
      ]
    : null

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
              <Button variant="primary" size="sm" onClick={onAddItem} style={{ whiteSpace: 'nowrap' }}>
                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                Add Item
              </Button>
            )}
          </div>
        </div>

        {/* ── Table ────────────────────────────────────────────────────── */}
        <TableView
          data={lineItems}
          columns={COLUMNS}
          actions={actions}
          loading={loading}
          bordered
          footerCells={footerCells}
          emptyText={
            searchText
              ? `No items match "${searchText}".`
              : 'No line items yet. Add an item to get started.'
          }
          emptyAction={
            canEdit
              ? {
                  label: 'Add Item',
                  icon: 'solar:add-circle-broken',
                  variant: 'primary',
                  onClick: onAddItem,
                }
              : null
          }
          srStartsFrom={0}
        />
      </CardBody>
    </Card>
  )
}

export default LineItemsSection
