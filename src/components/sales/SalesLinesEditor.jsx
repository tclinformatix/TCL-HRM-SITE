'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Form, Table } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatMoney } from '@/utils/numberFormatter'
import { computeDocument } from '@/utils/salesCalculations'
import { priceListApi } from './salesApi'

export const EMPTY_LINE = { item: '', quantity: '1', unit_price: '', discount_percent: '', tax_code: '', description: '' }

/** A saved document line as an editable row (keeps its id so the server updates, not replaces, it). */
export const lineToRow = (line, extra = []) => ({
  id: line.id,
  item: line.item,
  item_label: `${line.item_name} (${line.item_sku})`,
  uom_symbol: line.uom_symbol,
  quantity: String(line.quantity),
  unit_price: String(line.unit_price),
  price_source: line.price_source,
  discount_percent: Number(line.discount_percent) ? String(line.discount_percent) : '',
  discount_amount: Number(line.discount_amount) ? String(line.discount_amount) : '',
  tax_code: line.tax_code || '',
  description: line.description,
  ...Object.fromEntries(extra.map((k) => [k, line[k] ?? ''])),
})

/** Rows as the API's line payload: a blank price is priced by the server from the price lists. */
export const rowsToPayload = (rows, extra = []) => rows.map((r) => ({
  ...(r.id ? { id: r.id } : {}),
  item: r.item,
  quantity: r.quantity,
  unit_price: r.unit_price === '' ? null : r.unit_price,
  discount_percent: r.discount_percent === '' ? null : r.discount_percent,
  discount_amount: r.discount_amount ? r.discount_amount : null,
  tax_code: r.tax_code || null,
  description: r.description || '',
  // Untouched extras are left out so the server applies its default (order warehouse, from stock).
  ...Object.fromEntries(extra.filter((k) => r[k]).map((k) => [k, r[k]])),
}))

const SOURCE_LABELS = { customer: 'Customer list', group: 'Group list', company: 'Company list', explicit: 'Chosen list', manual: 'Manual' }

/**
 * Inline line-item editor for quotations and sales orders. Picking an item (or changing the
 * quantity) asks the ERP's `resolve_price` for the price unless the user has typed one, so the
 * screen shows what the server will charge; totals use the same rounding as the server.
 */
const SalesLinesEditor = ({
  companyId, customerId, priceListId, documentDate, kind = 'SALES', rows, setRows, taxCodes = [],
  headerDiscountPercent = 0, headerDiscountAmount = 0, extraColumns = [], disabled = false,
}) => {
  const [items, setItems] = useState([])
  const [search, setSearch] = useState('')
  const pending = useRef({})

  useEffect(() => {
    if (!companyId) return
    const timer = setTimeout(() => {
      priceListApi.items(companyId, search).then((res) => setItems(res?.data || [])).catch(() => setItems([]))
    }, 250)
    return () => clearTimeout(timer)
  }, [companyId, search])

  const rateOf = useCallback((taxCode) => Number(taxCodes.find((t) => String(t.id) === String(taxCode))?.rate || 0), [taxCodes])

  const update = (index, patch) => setRows((list) => list.map((r, i) => (i === index ? { ...r, ...patch } : r)))

  const fetchPrice = async (index, row) => {
    if (!row.item || !companyId) return
    const token = Symbol('price')
    pending.current[index] = token
    try {
      const res = await priceListApi.resolve({
        company: companyId,
item: row.item,
customer: customerId || undefined,
quantity: row.quantity || 1,
        date: documentDate || undefined,
price_list: priceListId || undefined,
kind,
      })
      if (pending.current[index] !== token) return
      const price = res?.data
      update(index, price?.found
        ? { unit_price: price.unit_price, price_source: price.source, discount_percent: Number(price.discount_percent) ? price.discount_percent : '' }
        : { unit_price: '', price_source: 'none' })
    } catch {
      update(index, { price_source: 'none' })
    }
  }

  const onItem = (index, itemId) => {
    const item = items.find((i) => i.id === itemId)
    const row = {
      ...rows[index],
item: itemId,
item_label: item ? `${item.name} (${item.sku})` : '',
uom_symbol: item?.sale_uom_symbol || '',
      description: item?.name || '',
tax_code: rows[index].tax_code || item?.default_tax_code || '',
unit_price: '',
price_source: '',
    }
    update(index, row)
    fetchPrice(index, row)
    setSearch('')  // the next row's picker starts from the full list
  }

  const onQuantity = (index, quantity) => {
    const row = { ...rows[index], quantity }
    update(index, { quantity })
    if (row.price_source && row.price_source !== 'manual') fetchPrice(index, row)
  }

  const totals = useMemo(() => computeDocument(
    rows.map((r) => ({ ...r, tax_rate: rateOf(r.tax_code) })), headerDiscountPercent, headerDiscountAmount,
  ), [rows, rateOf, headerDiscountPercent, headerDiscountAmount])

  const itemOptions = useMemo(() => {
    const known = items.map((i) => ({ value: i.id, label: `${i.name} (${i.sku})` }))
    rows.forEach((r) => { if (r.item && !known.some((o) => o.value === r.item)) known.push({ value: r.item, label: r.item_label || r.item }) })
    return known
  }, [items, rows])
  const taxOptions = taxCodes.map((t) => ({ value: String(t.id), label: `${t.code} (${Number(t.rate)}%)` }))

  return (
    <div>
      <div className="table-responsive">
        <Table bordered size="sm" className="align-middle fs-13 mb-2">
          <thead className="table-light">
            <tr>
              <th style={{ minWidth: 240 }}>Item</th>
              <th style={{ minWidth: 110 }}>Qty</th>
              <th style={{ minWidth: 60 }}>Unit</th>
              <th style={{ minWidth: 130 }}>Unit Price</th>
              <th style={{ minWidth: 90 }}>Disc %</th>
              <th style={{ minWidth: 140 }}>VAT</th>
              {extraColumns.map((c) => <th key={c.key} style={{ minWidth: c.width || 150 }}>{c.header}</th>)}
              <th className="text-end" style={{ minWidth: 120 }}>Net</th>
              <th className="text-end" style={{ minWidth: 120 }}>Total</th>
              <th style={{ width: 40 }} />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={9 + extraColumns.length} className="text-center text-muted py-3">No lines yet</td></tr>
            )}
            {rows.map((row, i) => (
              <tr key={row.id || i}>
                <td>
                  <UniversalSearchableDropdown options={itemOptions} value={row.item || ''} onChange={(e) => onItem(i, e.target.value)}
                    onSearchChange={setSearch} placeholder="Search item" showIcon={false} disabled={disabled || Boolean(row.locked)} />
                  {row.price_source === 'none' && <div className="text-danger fs-11 mt-1">No list price — enter one.</div>}
                </td>
                <td>
                  <Form.Control size="sm" type="number" min="0" step="0.001" value={row.quantity} disabled={disabled}
                    onChange={(e) => onQuantity(i, e.target.value)} />
                </td>
                <td className="text-muted">{row.uom_symbol || '—'}</td>
                <td>
                  <Form.Control size="sm" type="number" min="0" step="0.001" value={row.unit_price} disabled={disabled}
                    placeholder="From price list" onChange={(e) => update(i, { unit_price: e.target.value, price_source: 'manual' })} />
                  {row.price_source && row.price_source !== 'none' && (
                    <div className="text-muted fs-11 mt-1">{SOURCE_LABELS[row.price_source] || row.price_source}</div>
                  )}
                </td>
                <td>
                  <Form.Control size="sm" type="number" min="0" max="100" step="0.01" value={row.discount_percent} disabled={disabled}
                    onChange={(e) => update(i, { discount_percent: e.target.value, discount_amount: '' })} />
                </td>
                <td>
                  <UniversalSearchableDropdown options={taxOptions} value={row.tax_code ? String(row.tax_code) : ''}
                    onChange={(e) => update(i, { tax_code: e.target.value })} placeholder="No VAT" showIcon={false} disabled={disabled} />
                </td>
                {extraColumns.map((c) => <td key={c.key}>{c.render(row, (patch) => update(i, patch))}</td>)}
                <td className="text-end font-monospace">{formatMoney(totals.lines[i]?.net || 0)}</td>
                <td className="text-end font-monospace">{formatMoney(totals.lines[i]?.total || 0)}</td>
                <td className="text-center">
                  {!disabled && !row.locked && (
                    <button type="button" className="btn btn-link text-danger p-0" aria-label="Remove line"
                      onClick={() => setRows((list) => list.filter((_, idx) => idx !== i))}>
                      <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>
      <div className="d-flex justify-content-between align-items-start flex-wrap gap-2">
        {!disabled && (
          <AppButton size="sm" variant="soft-primary" icon="solar:add-circle-broken" onClick={() => setRows((list) => [...list, { ...EMPTY_LINE }])}>
            Add Line
          </AppButton>
        )}
        <SalesTotals totals={totals} className="ms-auto" />
      </div>
      {totals.headerExceedsBase && <div className="text-danger fs-12 mt-1">The order discount is more than the order value.</div>}
    </div>
  )
}

/** Gross → discount → net → VAT → total; takes computeDocument output or a saved document. */
export const SalesTotals = ({ totals, className = '' }) => {
  const rows = [
    ['Gross', totals.gross],
    ['Discount', -Number(totals.discount || 0)],
    ['Net (taxable)', totals.net],
    ['VAT', totals.tax],
  ]
  return (
    <Table size="sm" borderless className={`fs-13 mb-0 ${className}`} style={{ maxWidth: 320 }}>
      <tbody>
        {rows.map(([label, value]) => (
          <tr key={label}><td className="text-muted">{label}</td><td className="text-end font-monospace">{formatMoney(Number(value || 0))}</td></tr>
        ))}
        <tr className="border-top">
          <td className="fw-bold">Total</td><td className="text-end font-monospace fw-bold">{formatMoney(Number(totals.total || 0))}</td>
        </tr>
      </tbody>
    </Table>
  )
}

export default SalesLinesEditor
