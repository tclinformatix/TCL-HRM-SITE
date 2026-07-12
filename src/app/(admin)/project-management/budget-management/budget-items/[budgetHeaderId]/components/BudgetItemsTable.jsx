'use client'

import { memo } from 'react'
import Button from '@/components/ui/AppButton';
import { Badge, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import CopyButton from '@/components/ui/CopyButton'
import { formatNumber } from '@/utils/numberFormatter'

const formatQty = (value) => formatNumber(value, {
 minimumFractionDigits: 3,
maximumFractionDigits: 3 
})
const formatCost = (value) => formatNumber(value, {
 minimumFractionDigits: 3,
maximumFractionDigits: 3 
})

const formatUom = (name, symbol) => {
  if (!name && !symbol) return '—'
  return symbol ? `${name} (${symbol})` : name
}

const thStyle = {
  fontWeight: 600,
  fontSize: '0.78rem',
  letterSpacing: '0.05em',
  color: '#8a929d',
  backgroundColor: 'var(--bs-light-bg-subtle)',
  paddingTop: '0.6rem',
  paddingBottom: '0.6rem',
  whiteSpace: 'nowrap',
}

// ─────────────────────────────────────────────────────────────────────────────
// ActionButton
// ─────────────────────────────────────────────────────────────────────────────
const ActionButton = memo(({ action, record }) => {
  const { label, icon, variant = 'light', visible, visibleWhen, onClick, disabled = false, loading = false } = action
  const globalVisible = typeof visible === 'function' ? visible(record) : visible !== false
  if (!globalVisible) return null
  if (typeof visibleWhen === 'function' && !visibleWhen(record)) return null

  const isLoading = typeof loading === 'function' ? loading(record) : loading
  const isDisabled = typeof disabled === 'function' ? disabled(record) : disabled

  return (
    <Button
      variant={variant}
      size="sm"
      title={label}
      onClick={() => onClick?.(record)}
      disabled={isDisabled || isLoading}
      className="d-inline-flex align-items-center justify-content-center"
      style={{
 width: '32px',
height: '32px',
padding: 0 
}}>
      {isLoading ? (
        <Spinner animation="border" size="sm" style={{
 width: '0.9rem',
height: '0.9rem' 
}} />
      ) : (
        icon && <IconifyIcon icon={icon} className="fs-18" />
      )}
    </Button>
  )
})
ActionButton.displayName = 'ActionButton'

// ─────────────────────────────────────────────────────────────────────────────
// Column header rows
// ─────────────────────────────────────────────────────────────────────────────
const TableHead = ({ hasActions, categoryName, categoryCount }) => (
  <thead>
    <tr className="bg-primary bg-opacity-10" style={{ padding: 1 }}>
      <th colSpan={14}>
        <span className="fw-semibold text-dark me-2" style={{ fontSize: 12 }}>
          {categoryName}
        </span>
        <Badge bg="info" className="bg-opacity-10 text-primary fw-normal fs-11" style={{ fontSize: 10 }}>
          {categoryCount} item{categoryCount !== 1 ? 's' : ''}
        </Badge>
      </th>
    </tr>
    <tr>
      <th rowSpan={2} style={{
 ...thStyle,
textAlign: 'center',
width: 40 
}}>#</th>
      <th rowSpan={2} style={{
 ...thStyle,
minWidth: 150 
}}>Item SKU</th>
      <th rowSpan={2} style={thStyle}>Sub-category</th>
      <th rowSpan={2} style={thStyle}>Name</th>
      <th rowSpan={2} style={{
 ...thStyle,
textAlign: 'end',
whiteSpace: 'nowrap' 
}}>Planned Quantity</th>
      <th colSpan={3} style={{
 ...thStyle,
textAlign: 'center' 
}}>Unit</th>
      <th rowSpan={2} style={{
 ...thStyle,
textAlign: 'end',
whiteSpace: 'nowrap' 
}}>Unit Price</th>
      <th rowSpan={2} style={{
 ...thStyle,
textAlign: 'end',
whiteSpace: 'nowrap' 
}}>Planned Total Cost</th>
      <th rowSpan={2} style={{
 ...thStyle,
textAlign: 'end',
whiteSpace: 'nowrap' 
}}>Consumption</th>
      <th rowSpan={2} style={{
 ...thStyle,
textAlign: 'end',
whiteSpace: 'nowrap' 
}}>Total Committed Qty</th>
      <th rowSpan={2} style={{
 ...thStyle,
textAlign: 'end',
whiteSpace: 'nowrap' 
}}>Available</th>
      {hasActions && (
        <th rowSpan={2} style={{
 ...thStyle,
textAlign: 'center',
width: 80 
}}>Actions</th>
      )}
    </tr>
    <tr>
      <th style={thStyle}>Base</th>
      <th style={thStyle}>Purchase</th>
      <th style={thStyle}>Sale</th>
    </tr>
  </thead>
)

// Shared table class
const TABLE_CLASS = 'table table-bordered align-middle mb-0'

const NAME_CELL = {
 minWidth: 100,
whiteSpace: 'normal',
wordBreak: 'break-word' 
}
const SUBCAT_CELL = {
 minWidth: 120,
maxWidth: '180',
whiteSpace: 'normal', 
}

// ─────────────────────────────────────────────────────────────────────────────
// BudgetItemsTable
// ─────────────────────────────────────────────────────────────────────────────
const BudgetItemsTable = ({ categories = [], typeTotalCost, typeTotalQuantity, actions = [], loading = false, emptyText = 'No records found.' }) => {
  const hasActions = actions.length > 0
  const totalItems = categories.reduce((a, c) => a + (c.data?.length ?? 0), 0)

  if (loading) {
    return (
      <div className="text-center py-5">
        <Spinner animation="border" variant="primary" size="sm" className="me-2" />
        <span className="text-muted">Loading records…</span>
      </div>
    )
  }

  if (totalItems === 0) {
    return (
      <div className="text-center py-5">
        <IconifyIcon icon="solar:inbox-broken" className="text-muted d-block mx-auto mb-1" style={{ fontSize: 38 }} />
        <span className="text-muted">{emptyText}</span>
      </div>
    )
  }

  let rowIndex = 0

  return (
    <div className="p-2 table-responsive">
      <table className={TABLE_CLASS} style={{ width: '100%' }}>
        {categories.map((category) => {
          const catItems = category.data ?? []
          return (
            <>
              <TableHead key={category.name} hasActions={hasActions} categoryName={category.name} categoryCount={catItems.length} />
              <tbody>
                {catItems.map((item) => {
                  rowIndex += 1
                  const bi = item.boq_item ?? {}
                  return (
                    <tr key={item.id ?? rowIndex} style={{ verticalAlign: 'middle' }}>
                      <td className="text-muted text-center">{rowIndex}</td>
                      <td style={{
 minWidth: 150,
maxWidth: 220,
whiteSpace: 'normal' 
}}>
                        {bi.sku ? (
                          <div className="d-flex align-items-center justify-content-between gap-1">
                            <span className="text-secondary fw-normal fs-14 font-monospace">
                              {bi.sku}
                            </span>
                            <CopyButton text={String(bi.sku)} label="SKU" />
                          </div>
                        ) : ('—')}
                      </td>
                      <td style={SUBCAT_CELL}>{bi.sub_category_name ?? '—'}</td>
                      <td style={NAME_CELL}>
                        <span>{bi.name ?? '—'}</span>
                      </td>
                      <td className="text-end" style={{ whiteSpace: 'nowrap' }}>{formatQty(item.planned_quantity)}</td>
                      <td>{formatUom(bi.base_uom_name, bi.base_uom_symbol)}</td>
                      <td>{formatUom(bi.purchase_uom_name, bi.purchase_uom_symbol)}</td>
                      <td>{formatUom(bi.sale_uom_name, bi.sale_uom_symbol)}</td>
                      <td className="text-end" style={{ whiteSpace: 'nowrap' }}>{formatCost(item.planned_rate)}</td>
                      <td className="text-end" style={{ whiteSpace: 'nowrap' }}>{formatCost(item.planned_cost)}</td>
                      <td className="text-end" style={{ whiteSpace: 'nowrap' }}>{formatQty(item.consumption)}</td>
                      <td className="text-end" style={{ whiteSpace: 'nowrap' }}>{formatQty(item.committed_quantity)}</td>
                      <td className="text-end fw-semibold" style={{ whiteSpace: 'nowrap' }}>
                        {formatQty(item.available ?? (Number(item.planned_quantity || 0) - Number(item.committed_quantity || 0)))}
                      </td>
                      {hasActions && (
                        <td className="text-center" onClick={(e) => e.stopPropagation?.()}>
                          <div className="d-flex gap-1 align-items-center justify-content-end">
                            {actions.map((action) => (
                              <ActionButton key={action.key} action={action} record={item} />
                            ))}
                          </div>
                        </td>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </>
          )
        })}
        <tbody>
          <tr className="fw-semibold" style={{ backgroundColor: 'var(--bs-light-bg-subtle)' }}>
            <td colSpan={4} className="text-end pe-3 text-muted" style={{
 fontSize: '0.82rem',
letterSpacing: '0.04em' 
}}>
              Total Quantity
            </td>
            <td className="text-end text-dark">{formatQty(typeTotalQuantity)}</td>
            <td colSpan={4} className="text-end pe-3 text-muted" style={{
 fontSize: '0.82rem',
letterSpacing: '0.04em' 
}}>
              Total Cost
            </td>
            <td className="text-end text-primary">{formatCost(typeTotalCost)}</td>
            <td colSpan={hasActions ? 4 : 3} />
          </tr>
        </tbody>
      </table>
    </div>
  )
}

export default memo(BudgetItemsTable)
