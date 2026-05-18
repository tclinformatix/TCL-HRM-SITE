'use client'

import { useEffect, useState } from 'react'
import { Alert, Button, Form, Modal, Spinner } from 'react-bootstrap'
import { detailsApi } from '../utils/detailsApi'
import { PRIORITY_OPTIONS } from '../../../requisition-list/utils/helper'

// ─── Component ────────────────────────────────────────────────────────────────
const EditRequisitionModal = ({
  show,
  onHide,
  onSave,
  requisition,
  submitting,
  error,
}) => {
  const [form, setForm] = useState({
    priority:              '',
    cost_center:           '',
    from_store:            '',
    to_store:              '',
    description:           '',
    remarks:               '',
    required_by_date:      '',
    expected_delivery_date:'',
  })

  const [warehouses,     setWarehouses]     = useState([])
  const [costCenters,    setCostCenters]    = useState([])
  const [loadingOptions, setLoadingOptions] = useState(false)

  // ── Initialise form from current requisition values ──────────────
  useEffect(() => {
    if (requisition) {
      setForm({
        priority:               requisition.priority               || '',
        cost_center:            requisition.cost_center            || '',
        from_store:             requisition.from_store             || '',
        to_store:               requisition.to_store               || '',
        description:            requisition.description            || '',
        remarks:                requisition.remarks                || '',
        required_by_date:       requisition.required_by_date       || '',
        expected_delivery_date: requisition.expected_delivery_date || '',
      })
    }
  }, [requisition])

  // ── Load warehouses & cost centres when modal opens ──────────────
  useEffect(() => {
    if (!show) return
    let cancelled = false

    const load = async () => {
      setLoadingOptions(true)
      try {
        const [whs, ccs] = await Promise.all([
          detailsApi.getWarehouses(),
          detailsApi.getCostCenters(requisition?.project),
        ])
        if (cancelled) return
        setWarehouses(whs)
        setCostCenters(ccs)
      } catch {
        // silent — form remains usable with whatever loaded
      } finally {
        if (!cancelled) setLoadingOptions(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [show, requisition?.project])

  // ── Helpers ──────────────────────────────────────────────────────
  const set = (key, val) => setForm((f) => ({ ...f, [key]: val }))

  const handleSubmit = (e) => {
    e.preventDefault()
    const payload = {
      priority:               form.priority               || undefined,
      cost_center:            form.cost_center            || null,
      from_store:             form.from_store             || undefined,
      to_store:               form.to_store               || undefined,
      description:            form.description,
      remarks:                form.remarks,
      required_by_date:       form.required_by_date       || null,
      expected_delivery_date: form.expected_delivery_date || null,
    }
    // Strip explicit undefined so PATCH only sends provided fields
    Object.keys(payload).forEach((k) => payload[k] === undefined && delete payload[k])
    onSave(payload)
  }

  // ── Render ───────────────────────────────────────────────────────
  return (
    <Modal show={show} onHide={onHide} size="lg" backdrop="static" scrollable>
      <Modal.Header closeButton>
        <Modal.Title className="fs-6">Edit Requisition</Modal.Title>
      </Modal.Header>

      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          {error && <Alert variant="danger" className="py-2 mb-3">{error}</Alert>}

          {/* Read-only project info */}
          <div className="p-2 rounded border bg-light mb-3">
            <small className="text-muted d-block mb-1" style={{ fontSize: '0.7rem', textTransform: 'uppercase', fontWeight: 600 }}>Project</small>
            <span className="fw-medium">{requisition?.project_name || '—'}</span>
            {requisition?.project_short_name && (
              <small className="text-muted ms-2">({requisition.project_short_name})</small>
            )}
          </div>

          <div className="row g-3">
            {/* Priority */}
            <div className="col-md-6">
              <Form.Group>
                <Form.Label className="fw-medium small">
                  Priority <span className="text-danger">*</span>
                </Form.Label>
                <Form.Select
                  value={form.priority}
                  onChange={(e) => set('priority', e.target.value)}
                  required>
                  <option value="">Select priority…</option>
                  {PRIORITY_OPTIONS.map((p) => (
                    <option key={p.value} value={p.value}>{p.label}</option>
                  ))}
                </Form.Select>
              </Form.Group>
            </div>

            {/* Cost Center */}
            <div className="col-md-6">
              <Form.Group>
                <Form.Label className="fw-medium small">Cost Center</Form.Label>
                <Form.Select
                  value={form.cost_center}
                  onChange={(e) => set('cost_center', e.target.value)}
                  disabled={loadingOptions}>
                  <option value="">— None —</option>
                  {costCenters.map((cc) => (
                    <option key={cc.id} value={cc.id}>
                      {cc.cost_center_name}
                      {cc.short_name ? ` (${cc.short_name})` : ''}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </div>

            {/* From Store */}
            <div className="col-md-6">
              <Form.Group>
                <Form.Label className="fw-medium small">
                  From Store <span className="text-danger">*</span>
                </Form.Label>
                <Form.Select
                  value={form.from_store}
                  onChange={(e) => set('from_store', e.target.value)}
                  required
                  disabled={loadingOptions}>
                  <option value="">
                    {loadingOptions ? 'Loading…' : 'Select store…'}
                  </option>
                  {warehouses.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({w.code})
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </div>

            {/* To Store */}
            <div className="col-md-6">
              <Form.Group>
                <Form.Label className="fw-medium small">
                  To Store <span className="text-danger">*</span>
                </Form.Label>
                <Form.Select
                  value={form.to_store}
                  onChange={(e) => set('to_store', e.target.value)}
                  required
                  disabled={loadingOptions}>
                  <option value="">
                    {loadingOptions ? 'Loading…' : 'Select store…'}
                  </option>
                  {warehouses.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({w.code})
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </div>

            {/* Required By Date */}
            <div className="col-md-6">
              <Form.Group>
                <Form.Label className="fw-medium small">Required By</Form.Label>
                <Form.Control
                  type="date"
                  value={form.required_by_date}
                  onChange={(e) => set('required_by_date', e.target.value)}
                />
              </Form.Group>
            </div>

            {/* Expected Delivery */}
            <div className="col-md-6">
              <Form.Group>
                <Form.Label className="fw-medium small">Expected Delivery</Form.Label>
                <Form.Control
                  type="date"
                  value={form.expected_delivery_date}
                  onChange={(e) => set('expected_delivery_date', e.target.value)}
                />
              </Form.Group>
            </div>

            {/* Description */}
            <div className="col-12">
              <Form.Group>
                <Form.Label className="fw-medium small">Description</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  value={form.description}
                  onChange={(e) => set('description', e.target.value)}
                  placeholder="Requisition description…"
                />
              </Form.Group>
            </div>

            {/* Remarks */}
            <div className="col-12">
              <Form.Group>
                <Form.Label className="fw-medium small">Remarks</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  value={form.remarks}
                  onChange={(e) => set('remarks', e.target.value)}
                  placeholder="Internal remarks…"
                />
              </Form.Group>
            </div>
          </div>
        </Modal.Body>

        <Modal.Footer>
          <Button variant="light" onClick={onHide} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={submitting || loadingOptions}>
            {submitting ? (
              <>
                <Spinner size="sm" className="me-1" />
                Saving…
              </>
            ) : (
              'Save Changes'
            )}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default EditRequisitionModal
