'use client'

import { useEffect, useMemo, useState } from 'react'
import { Form, Modal, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatAmount } from '@/utils/numberFormatter'

const num = (v) => Number(v || 0)
const qty = (v) => num(v).toLocaleString(undefined, { maximumFractionDigits: 3 })

/**
 * A signatory lowering line quantities before approving. Each line can go down to anything
 * above zero, and back up to — never beyond — what the requester asked for in this round.
 * One reason covers the whole change; the server records it per line and tells the requester.
 */
const AdjustQuantitiesModal = ({ show, onHide, lineItems = [], onSave, saving = false }) => {
  const [values, setValues] = useState({})
  const [reason, setReason] = useState('')

  useEffect(() => {
    if (!show) return
    setValues(Object.fromEntries(lineItems.map((l) => [l.id, String(num(l.requisition_quantity))])))
    setReason('')
  }, [show, lineItems])

  const rows = useMemo(() => lineItems.map((line) => {
    const requested = num(line.requested_quantity ?? line.requisition_quantity)
    const current = num(line.requisition_quantity)
    const raw = values[line.id] ?? ''
    const next = raw === '' ? NaN : Number(raw)
    let error = null
    if (Number.isNaN(next)) error = 'Enter a quantity'
    else if (next <= 0) error = 'Must be above 0 — reject the requisition to refuse it'
    else if (next > requested + 1e-9) error = `No more than the ${qty(requested)} requested`
    const changed = !error && Math.abs(next - current) > 1e-9
    const price = num(line.unit_price)
    return { line, requested, current, next, error, changed, deltaValue: changed ? (next - current) * price : 0 }
  }), [lineItems, values])

  const changedRows = rows.filter((r) => r.changed)
  const hasErrors = rows.some((r) => r.error)
  const valueChange = changedRows.reduce((s, r) => s + r.deltaValue, 0)
  const canSave = !saving && !hasErrors && changedRows.length > 0 && reason.trim().length > 0

  const submit = (e) => {
    e.preventDefault()
    if (!canSave) return
    onSave({
      reason: reason.trim(),
      lines: changedRows.map((r) => ({ line_id: r.line.id, quantity: String(r.next) })),
    })
  }

  return (
    <Modal show={show} onHide={saving ? undefined : onHide} size="xl" centered backdrop="static">
      <Form onSubmit={submit}>
        <Modal.Header closeButton={!saving}>
          <Modal.Title className="fs-16 d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:tuning-square-2-broken" className="text-primary" />
            Adjust Quantities Before Approval
          </Modal.Title>
        </Modal.Header>
        <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
          <div className="small text-muted mb-2">
            Lower what should be approved. A line can be set anywhere above zero up to the quantity
            requested; the requester is notified with your reason. Approve or reject the requisition
            separately once you are done.
          </div>
          <Table bordered size="sm" className="align-middle fs-13 mb-3">
            <thead className="table-light">
              <tr>
                <th style={{ width: 50 }}>#</th>
                <th>Item</th>
                <th className="text-end" style={{ width: 120 }}>Requested</th>
                <th className="text-end" style={{ width: 120 }}>Current</th>
                <th style={{ width: 190 }}>Approve quantity</th>
                <th className="text-end" style={{ width: 140 }}>Value change</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ line, requested, current, error, changed, deltaValue }) => (
                <tr key={line.id} className={changed ? 'table-warning' : ''}>
                  <td className="font-monospace text-muted">{line.line_no}</td>
                  <td>
                    <div className="fw-medium text-dark">{line.item_name}</div>
                    {line.item_sku && <div className="text-muted fs-11">{line.item_sku}</div>}
                  </td>
                  <td className="text-end font-monospace">{qty(requested)} <span className="text-muted fs-11">{line.unit_symbol}</span></td>
                  <td className="text-end font-monospace">{qty(current)}</td>
                  <td>
                    <Form.Control
                      type="number"
                      size="sm"
                      step="0.001"
                      min="0.001"
                      max={requested}
                      value={values[line.id] ?? ''}
                      onChange={(e) => setValues((v) => ({ ...v, [line.id]: e.target.value }))}
                      isInvalid={!!error}
                      disabled={saving}
                    />
                    {error && <Form.Control.Feedback type="invalid" className="d-block">{error}</Form.Control.Feedback>}
                  </td>
                  <td className={`text-end font-monospace ${deltaValue < 0 ? 'text-success' : deltaValue > 0 ? 'text-danger' : 'text-muted'}`}>
                    {changed ? `${deltaValue > 0 ? '+' : '−'} ${formatAmount(Math.abs(deltaValue))}` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
          <Form.Group>
            <Form.Label className="fw-semibold fs-13">
              Reason <span className="text-danger">*</span>
            </Form.Label>
            <Form.Control
              as="textarea"
              rows={2}
              value={reason}
              maxLength={1000}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Only half is needed this month; the rest will be requested with phase 2."
              disabled={saving}
            />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer className="justify-content-between">
          <span className="fs-13 text-muted">
            {changedRows.length
              ? <>{changedRows.length} line{changedRows.length === 1 ? '' : 's'} changed · value {valueChange <= 0 ? 'down' : 'up'} by <b className="text-dark">{formatAmount(Math.abs(valueChange))}</b></>
              : 'No changes yet'}
          </span>
          <div className="d-flex gap-2">
            <AppButton variant="light" onClick={onHide} disabled={saving}>Cancel</AppButton>
            <AppButton type="submit" variant="primary" disabled={!canSave} loading={saving}>
              Save Adjustments
            </AppButton>
          </div>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default AdjustQuantitiesModal
