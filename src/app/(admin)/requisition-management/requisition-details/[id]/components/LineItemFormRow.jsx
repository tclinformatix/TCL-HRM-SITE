'use client'

import { useEffect, useMemo, useState } from 'react'
import { Form, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { detailsApi } from '../utils/detailsApi'
import { fmt } from '../../../requisition-list/utils/helper'

// ── Item type options (matches model ITEM_TYPE) ───────────────────────────────
// NOTE: This lightweight inline row only supports GENERAL_ITEMS. BUDGETED_BOQ_ITEMS
// require the full Project Work → BOQ Header → BOQ Item → Budget Item cascade, which
// lives in AddEditLineItemModal; the items-by-type endpoint rejects budgeted lookups
// without a boq_header_line_item. (This component is currently unused.)
const ITEM_TYPE_OPTIONS = [
  {
 value: 'GENERAL_ITEMS',
label: 'General Items' 
},
]

const EMPTY_ROW = {
  requisition_item_type: 'GENERAL_ITEMS',
  requisition_item:      '',
  project_work:          '',
  requisition_quantity:  '',
  unit:                  '',
  unit_price:            '0',
  requisition_remarks:   '',
  specification:         '',
}

// ── Numeric display helper ─────────────────────────────────────────────────────
const Num = ({ v, dash = '—' }) =>
  v != null && v !== '' ? <span>{Number(v).toLocaleString(undefined, { maximumFractionDigits: 4 })}</span> : <span className="text-muted">{dash}</span>

// ── Component ──────────────────────────────────────────────────────────────────
/**
 * A single editable table row for adding a requisition line item inline.
 *
 * Props:
 *   rowKey        – stable key for this pending row
 *   requisition   – parent requisition object ({ id, project_code })
 *   projectWorks  – already-loaded project work options [{ project_work_id, project_work_name }]
 *   uoms          – already-loaded UOM list [{ id, name, symbol }]
 *   colSpan       – total column count of the data table (used for the spec row)
 *   onSave        – async (payload) => void — called with the line item payload
 *   onCancel      – () => void
 *   submitting    – boolean — true while parent is saving this row
 */
const LineItemFormRow = ({
  rowKey,
  requisition,
  projectWorks = [],
  uoms = [],
  onSave,
  onCancel,
  submitting = false,
}) => {
  const [row, setRow] = useState(EMPTY_ROW)
  const [items,        setItems]        = useState([])
  const [loadingItems, setLoadingItems] = useState(false)
  const [itemSearch,   setItemSearch]   = useState('')
  const [showSpec,     setShowSpec]     = useState(false)
  const [selectedItem, setSelectedItem] = useState(null)

  const set = (k, v) => setRow((r) => ({
 ...r,
[k]: v 
}))

  // ── Re-initialise if rowKey changes (new row triggered from parent) ─────────
  useEffect(() => {
    setRow(EMPTY_ROW)
    setItems([])
    setSelectedItem(null)
    setItemSearch('')
    setShowSpec(false)
  }, [rowKey])

  // ── Fetch items when item type changes ──────────────────────────────────────
  useEffect(() => {
    let cancelled = false
    const load = async () => {
      setLoadingItems(true)
      setRow((r) => ({
 ...r,
requisition_item: '',
unit: '' 
}))
      setSelectedItem(null)
      setItemSearch('')
      try {
        const data = await detailsApi.getItemsByType(
          row.requisition_item_type,
          requisition?.project_code ?? null,
        )
        if (!cancelled) setItems(data)
      } catch {
        if (!cancelled) setItems([])
      } finally {
        if (!cancelled) setLoadingItems(false)
      }
    }
    if (row.requisition_item_type) load()
    return () => { cancelled = true }
  }, [row.requisition_item_type, requisition?.project_code]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Filter items by search ──────────────────────────────────────────────────
  const filteredItems = useMemo(
    () =>
      itemSearch.trim()
        ? items.filter(
            (i) =>
              i.name?.toLowerCase().includes(itemSearch.toLowerCase()) ||
              i.sku?.toLowerCase().includes(itemSearch.toLowerCase()),
          )
        : items,
    [items, itemSearch],
  )

  // ── Item selection → auto-fill unit ────────────────────────────────────────
  const handleItemSelect = (itemId) => {
    set('requisition_item', itemId)
    const item = items.find((i) => i.id === itemId)
    setSelectedItem(item ?? null)
    if (item?.base_uom?.id) set('unit', item.base_uom.id)
  }

  // ── Auto-compute line total ─────────────────────────────────────────────────
  const lineTotal = useMemo(() => {
    const q = parseFloat(row.requisition_quantity) || 0
    const p = parseFloat(row.unit_price) || 0
    return q * p
  }, [row.requisition_quantity, row.unit_price])

  // ── Submit ──────────────────────────────────────────────────────────────────
  const handleSave = (e) => {
    e.preventDefault()
    onSave({
      requisition_item:      row.requisition_item,
      requisition_item_type: row.requisition_item_type,
      project_work:          row.project_work || null,
      requisition_quantity:  row.requisition_quantity,
      unit:                  row.unit,
      unit_price:            row.unit_price || '0',
      requisition_remarks:   row.requisition_remarks || '',
      specification:         row.specification || '',
    })
  }

  const canSave = !submitting && !loadingItems && !!row.requisition_item &&
    !!row.requisition_quantity && Number(row.requisition_quantity) > 0 && !!row.unit

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <>
      <tr style={{
 backgroundColor: 'var(--bs-primary-bg-subtle)',
verticalAlign: 'middle' 
}}>
        {/* # placeholder */}
        <td className="text-muted ps-2" style={{ width: 36 }}>
          <IconifyIcon icon="solar:add-circle-broken" className="text-primary" />
        </td>

        {/* Item Type */}
        <td style={{ minWidth: 140 }}>
          <Form.Select
            value={row.requisition_item_type}
            onChange={(e) => set('requisition_item_type', e.target.value)}
            size="sm"
            style={{ fontSize: '0.78rem' }}>
            {ITEM_TYPE_OPTIONS.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </Form.Select>
        </td>

        {/* Item — search + select */}
        <td style={{ minWidth: 220 }}>
          <Form.Control
            type="text"
            size="sm"
            placeholder="Search…"
            value={itemSearch}
            onChange={(e) => setItemSearch(e.target.value)}
            disabled={loadingItems}
            className="mb-1"
            style={{ fontSize: '0.78rem' }}
          />
          <Form.Select
            value={row.requisition_item}
            onChange={(e) => handleItemSelect(e.target.value)}
            size="sm"
            required
            disabled={loadingItems}
            style={{ fontSize: '0.78rem' }}>
            <option value="">
              {loadingItems ? 'Loading…' : '— Select item —'}
            </option>
            {filteredItems.map((i) => (
              <option key={i.id} value={i.id}>
                {i.name}{i.sku ? ` (${i.sku})` : ''}
              </option>
            ))}
          </Form.Select>
          {selectedItem && (
            <small className="text-muted d-block mt-1" style={{ fontSize: '0.7rem' }}>
              {selectedItem.category}{selectedItem.sub_category ? ` › ${selectedItem.sub_category}` : ''}
              {selectedItem.base_uom ? ` · ${selectedItem.base_uom.symbol}` : ''}
            </small>
          )}
        </td>

        {/* Project Work */}
        <td style={{ minWidth: 160 }}>
          <Form.Select
            value={row.project_work}
            onChange={(e) => set('project_work', e.target.value)}
            size="sm"
            style={{ fontSize: '0.78rem' }}>
            <option value="">— None —</option>
            {projectWorks.map((pw) => (
              <option key={pw.project_work_id} value={pw.project_work_id}>
                {pw.project_work_name} - ({pw.project_work_id})
              </option>
            ))}
          </Form.Select>
        </td>

        {/* BOQ Planned Qty — read-only */}
        <td className="text-end" style={{ minWidth: 90 }}>
          <small className="text-muted">
            <Num v={selectedItem?.boq_planned_quantity} />
          </small>
        </td>

        {/* Available Qty — n/a until item is saved (backend computes) */}
        <td className="text-center" style={{ minWidth: 80 }}>
          <small className="text-muted">—</small>
        </td>

        {/* Remaining Qty — n/a until saved */}
        <td className="text-center" style={{ minWidth: 80 }}>
          <small className="text-muted">—</small>
        </td>

        {/* Consumed Qty — n/a until saved */}
        <td className="text-center" style={{ minWidth: 80 }}>
          <small className="text-muted">—</small>
        </td>

        {/* Remarks */}
        <td style={{ minWidth: 160 }}>
          <Form.Control
            type="text"
            size="sm"
            placeholder="Remarks…"
            value={row.requisition_remarks}
            onChange={(e) => set('requisition_remarks', e.target.value)}
            style={{ fontSize: '0.78rem' }}
          />
        </td>

        {/* Req Qty */}
        <td style={{ minWidth: 100 }}>
          <Form.Control
            type="number"
            size="sm"
            min="0.0001"
            step="any"
            placeholder="0"
            value={row.requisition_quantity}
            onChange={(e) => set('requisition_quantity', e.target.value)}
            required
            style={{ fontSize: '0.78rem' }}
          />
        </td>

        {/* Unit */}
        <td style={{ minWidth: 110 }}>
          <Form.Select
            value={row.unit}
            onChange={(e) => set('unit', e.target.value)}
            size="sm"
            required
            style={{ fontSize: '0.78rem' }}>
            <option value="">Unit…</option>
            {uoms.map((u) => (
              <option key={u.id} value={u.id}>
                {u.symbol}
              </option>
            ))}
          </Form.Select>
        </td>

        {/* Unit Price */}
        <td style={{ minWidth: 100 }}>
          <Form.Control
            type="number"
            size="sm"
            min="0"
            step="any"
            placeholder="0.00"
            value={row.unit_price}
            onChange={(e) => set('unit_price', e.target.value)}
            style={{ fontSize: '0.78rem' }}
          />
        </td>

        {/* Line Total — computed */}
        <td className="text-end" style={{ minWidth: 100 }}>
          <span className="fw-semibold" style={{ fontSize: '0.83rem' }}>
            {fmt(lineTotal)}
          </span>
        </td>

        {/* Spec toggle + Save/Cancel actions */}
        <td style={{
 whiteSpace: 'nowrap',
minWidth: 110 
}}>
          <div className="d-flex gap-1 align-items-center">
            <AppButton
              variant="outline-secondary"
              size="sm"
              title={showSpec ? 'Hide specification' : 'Add specification'}
              onClick={() => setShowSpec((s) => !s)}
              style={{
 width: 28,
height: 28,
padding: 0 
}}>
              <IconifyIcon icon={showSpec ? 'solar:eye-closed-broken' : 'solar:document-add-broken'} className="fs-16" />
            </AppButton>
            <AppButton
              variant="soft-success"
              size="sm"
              title="Save line item"
              onClick={handleSave}
              disabled={!canSave}
              style={{
 width: 28,
height: 28,
padding: 0 
}}>
              {submitting
                ? <Spinner size="sm" style={{
 width: 12,
height: 12 
}} />
                : <IconifyIcon icon="solar:check-circle-broken" className="fs-16" />}
            </AppButton>
            <AppButton
              variant="soft-danger"
              size="sm"
              title="Cancel"
              onClick={onCancel}
              disabled={submitting}
              style={{
 width: 28,
height: 28,
padding: 0 
}}>
              <IconifyIcon icon="solar:close-circle-broken" className="fs-16" />
            </AppButton>
          </div>
        </td>
      </tr>

      {/* Specification row — shown only when toggled */}
      {showSpec && (
        <tr style={{ backgroundColor: 'var(--bs-primary-bg-subtle)' }}>
          <td />
          <td colSpan={13} className="pt-0 pb-2 ps-2 pe-3">
            <Form.Control
              as="textarea"
              rows={2}
              size="sm"
              placeholder="Technical specification (optional)…"
              value={row.specification}
              onChange={(e) => set('specification', e.target.value)}
              style={{
 fontSize: '0.78rem',
resize: 'vertical' 
}}
            />
          </td>
        </tr>
      )}
    </>
  )
}

export default LineItemFormRow
