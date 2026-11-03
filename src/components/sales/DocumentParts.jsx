'use client'

import { useEffect, useState } from 'react'
import { Form, Table } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { money } from './salesHelpers'

/** Read-only lines of a quotation / order; `extra` adds columns ({ key, label, render }). */
export const DocumentLinesTable = ({ lines = [], extra = [] }) => (
  <div className="table-responsive">
    <Table bordered hover size="sm" className="align-middle fs-13 mb-0">
      <thead className="table-light">
        <tr>
          <th>#</th><th>Item</th><th className="text-end">Qty</th><th>Unit</th><th className="text-end">Price</th>
          <th className="text-end">Discount</th><th className="text-end">Net</th><th className="text-end">VAT</th><th className="text-end">Total</th>
          {extra.map((c) => <th key={c.key} className={c.align === 'end' ? 'text-end' : ''}>{c.label}</th>)}
        </tr>
      </thead>
      <tbody>
        {lines.map((l) => (
          <tr key={l.id}>
            <td>{l.line_no}</td>
            <td>
              <div className="fw-semibold">{l.item_name}</div>
              <div className="text-muted fs-11">{l.item_sku}{l.price_source ? ` · ${l.price_source} price` : ''}</div>
            </td>
            <td className="text-end font-monospace">{Number(l.quantity)}</td>
            <td>{l.uom_symbol}</td>
            <td className="text-end font-monospace">{money(l.unit_price)}</td>
            <td className="text-end font-monospace">{money(Number(l.line_discount) + Number(l.header_discount))}</td>
            <td className="text-end font-monospace">{money(l.net_amount)}</td>
            <td className="text-end font-monospace">{money(l.tax_amount)}<div className="text-muted fs-11">{l.tax_code_name || ''}</div></td>
            <td className="text-end font-monospace fw-semibold">{money(l.line_total)}</td>
            {extra.map((c) => <td key={c.key} className={c.align === 'end' ? 'text-end font-monospace' : ''}>{c.render(l)}</td>)}
          </tr>
        ))}
      </tbody>
    </Table>
  </div>
)

/**
 * A confirm dialog that asks for a reason (and optionally a choice, e.g. a lost reason).
 * `onSubmit({ reason, choice })` should return a promise; the modal shows the busy state.
 */
export const ReasonModal = ({ show, onHide, title, message, submitLabel = 'Confirm', variant = 'danger', onSubmit, choices, choiceLabel, reasonRequired = true }) => {
  const [reason, setReason] = useState('')
  const [choice, setChoice] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (show) { setReason(''); setChoice('') } }, [show])

  const submit = async () => {
    if (choices && !choice) return
    if (reasonRequired && !reason.trim()) return
    setBusy(true)
    try { await onSubmit({ reason: reason.trim(), choice }) } finally { setBusy(false) }
  }

  return (
    <AppModal show={show} onHide={onHide} title={title} size="md" onSubmit={submit} submitLabel={submitLabel} submitVariant={variant}
      submitting={busy} submitDisabled={(choices && !choice) || (reasonRequired && !reason.trim())}>
      {message && <p className="fs-13 text-muted">{message}</p>}
      {choices && (
        <Form.Group className="mb-2">
          <Form.Label className="fs-12 fw-semibold">{choiceLabel} <span className="text-danger">*</span></Form.Label>
          <UniversalSearchableDropdown options={choices} value={choice} onChange={(e) => setChoice(e.target.value)} showIcon={false} />
        </Form.Group>
      )}
      <Form.Group>
        <Form.Label className="fs-12 fw-semibold">{choices ? 'Remarks' : 'Reason'} {reasonRequired && <span className="text-danger">*</span>}</Form.Label>
        <Form.Control as="textarea" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
      </Form.Group>
    </AppModal>
  )
}

/**
 * Pick lines and quantities to carry into a new sales order (from a quotation, or a blanket
 * call-off). `lines`: [{ id, item_name, uom_symbol, left }]. `onSubmit({ lines, warehouse })`
 * receives `[{ line, quantity }]` and returns a promise.
 */
export const PickLinesModal = ({ show, onHide, title, submitLabel, lines = [], warehouses = [], onSubmit, emptyText = 'Nothing is left to order.' }) => {
  const [rows, setRows] = useState([])
  const [warehouse, setWarehouse] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!show) return
    setWarehouse('')
    setRows(lines.filter((l) => Number(l.left) > 0).map((l) => ({
      line: l.id, name: l.item_name, uom: l.uom_symbol, left: Number(l.left), quantity: String(Number(l.left)), pick: true,
    })))
  }, [show]) // eslint-disable-line react-hooks/exhaustive-deps

  const set = (index, patch) => setRows((list) => list.map((r, i) => (i === index ? { ...r, ...patch } : r)))
  const picked = rows.filter((r) => r.pick && Number(r.quantity) > 0)
  const tooMuch = picked.some((r) => Number(r.quantity) > r.left)

  const submit = async () => {
    if (!picked.length || tooMuch) return
    setBusy(true)
    try {
      await onSubmit({ lines: picked.map((r) => ({ line: r.line, quantity: r.quantity })), warehouse: warehouse || null })
    } finally {
      setBusy(false)
    }
  }

  return (
    <AppModal show={show} onHide={onHide} title={title} size="lg" onSubmit={submit} submitLabel={submitLabel} submitting={busy}
      submitDisabled={!picked.length || tooMuch}>
      <Form.Group className="mb-3">
        <Form.Label className="fs-12 fw-semibold">Ship From Warehouse</Form.Label>
        <UniversalSearchableDropdown options={warehouses.map((w) => ({ value: String(w.id), label: `${w.name} (${w.code})` }))}
          value={warehouse} onChange={(e) => setWarehouse(e.target.value)} placeholder="Keep each line's warehouse" showIcon={false} />
      </Form.Group>
      {rows.length === 0 ? <div className="text-muted fs-13">{emptyText}</div> : (
        <Table bordered size="sm" className="fs-13 align-middle">
          <thead className="table-light"><tr><th /><th>Item</th><th className="text-end">Left</th><th style={{ width: 140 }}>Quantity</th></tr></thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.line}>
                <td className="text-center"><Form.Check checked={r.pick} onChange={(e) => set(i, { pick: e.target.checked })} /></td>
                <td>{r.name}</td>
                <td className="text-end font-monospace">{r.left} {r.uom}</td>
                <td>
                  <Form.Control size="sm" type="number" min="0" max={r.left} step="0.001" value={r.quantity} disabled={!r.pick}
                    isInvalid={r.pick && Number(r.quantity) > r.left} onChange={(e) => set(i, { quantity: e.target.value })} />
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </AppModal>
  )
}
