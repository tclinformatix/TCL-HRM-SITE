'use client'

import { useEffect, useMemo, useState } from 'react'
import { Alert, Button, Form, Modal, Spinner } from 'react-bootstrap'
import { detailsApi } from '../utils/detailsApi'

const ITEM_TYPE_OPTIONS = [
  { value: 'RAW_MATERIAL', label: 'Raw Material' },
  { value: 'SERVICE',      label: 'Service' },
  { value: 'OVERHEAD',     label: 'Overhead' },
  { value: 'CONSUMABLE',   label: 'Consumable' },
  { value: 'EQUIPMENT',    label: 'Equipment' },
]

const EMPTY_FORM = {
  requisition_item:      '',
  requisition_item_type: 'RAW_MATERIAL',
  project_work:          '',
  requisition_quantity:  '',
  unit:                  '',
  unit_price:            '0',
  requisition_remarks:   '',
  specification:         '',
}

// ─── Component ────────────────────────────────────────────────────────────────
const AddEditLineItemModal = ({
  show,
  onHide,
  onSave,
  mode = 'add',        // 'add' | 'edit'
  lineItem = null,     // populated only in edit mode
  requisition,
  submitting,
  error,
}) => {
  const isEdit = mode === 'edit'

  const [form, setForm] = useState(EMPTY_FORM)
  const [availableItems, setAvailableItems] = useState([])
  const [projectWorks,   setProjectWorks]   = useState([])
  const [uoms,           setUoms]           = useState([])
  const [loadingOptions, setLoadingOptions] = useState(false)
  const [itemSearch,     setItemSearch]     = useState('')

  // ── Initialise form for edit mode ────────────────────────────────
  useEffect(() => {
    if (isEdit && lineItem) {
      setForm({
        requisition_item:      lineItem.requisition_item      ?? '',
        requisition_item_type: lineItem.requisition_item_type ?? 'RAW_MATERIAL',
        project_work:          lineItem.project_work          ?? '',
        requisition_quantity:  lineItem.requisition_quantity  ?? '',
        unit:                  lineItem.unit                  ?? '',
        unit_price:            lineItem.unit_price            ?? '0',
        requisition_remarks:   lineItem.requisition_remarks   ?? '',
        specification:         lineItem.specification         ?? '',
      })
    } else if (!isEdit) {
      setForm(EMPTY_FORM)
      setItemSearch('')
    }
  }, [isEdit, lineItem, show])

  // ── Load dropdown data when modal opens ──────────────────────────
  useEffect(() => {
    if (!show) return
    let cancelled = false

    const load = async () => {
      setLoadingOptions(true)
      try {
        const [items, works, uomList] = await Promise.all([
          detailsApi.getAvailableItems(),
          detailsApi.getProjectWorks(requisition?.project_code),
          detailsApi.getUoms(),
        ])
        if (cancelled) return
        setAvailableItems(items)
        setProjectWorks(works)
        setUoms(uomList)
      } catch {
        // silent – form remains usable with whatever loaded
      } finally {
        if (!cancelled) setLoadingOptions(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [show, requisition?.project_code])

  // ── Helpers ──────────────────────────────────────────────────────
  const set = (key, val) => setForm((f) => ({ ...f, [key]: val }))

  const filteredItems = useMemo(
    () =>
      itemSearch.trim()
        ? availableItems.filter(
            (i) =>
              i.name?.toLowerCase().includes(itemSearch.toLowerCase()) ||
              i.sku?.toLowerCase().includes(itemSearch.toLowerCase()),
          )
        : availableItems,
    [availableItems, itemSearch],
  )

  const handleItemSelect = (itemId) => {
    set('requisition_item', itemId)
    const item = availableItems.find((i) => i.id === itemId)
    if (item?.base_uom?.id) set('unit', item.base_uom.id)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const payload = {
      requisition_item_type: form.requisition_item_type,
      project_work:          form.project_work || null,
      requisition_quantity:  form.requisition_quantity,
      unit:                  form.unit,
      unit_price:            form.unit_price || '0',
      requisition_remarks:   form.requisition_remarks || '',
      specification:         form.specification        || '',
    }
    if (!isEdit) payload.requisition_item = form.requisition_item
    onSave(payload)
  }

  const canSubmit = isEdit
    ? !submitting && !loadingOptions
    : !submitting && !loadingOptions && !!form.requisition_item

  // ── Render ───────────────────────────────────────────────────────
  return (
    <Modal show={show} onHide={onHide} size="lg" backdrop="static" scrollable>
      <Modal.Header closeButton>
        <Modal.Title className="fs-6">
          {isEdit
            ? `Edit Line ${lineItem?.line_no ?? ''} — ${lineItem?.item_name ?? ''}`
            : 'Add Line Item'}
        </Modal.Title>
      </Modal.Header>

      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          {error && <Alert variant="danger" className="py-2 mb-3">{error}</Alert>}

          <div className="row g-3">
            {/* ── Item selection (add only) ─────────────────────── */}
            {!isEdit && (
              <>
                <div className="col-12">
                  <Form.Group>
                    <Form.Label className="fw-medium small">Search Item</Form.Label>
                    <Form.Control
                      type="text"
                      placeholder="Type name or SKU to filter…"
                      value={itemSearch}
                      onChange={(e) => setItemSearch(e.target.value)}
                      disabled={loadingOptions}
                    />
                  </Form.Group>
                </div>
                <div className="col-12">
                  <Form.Group>
                    <Form.Label className="fw-medium small">
                      Item <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Select
                      value={form.requisition_item}
                      onChange={(e) => handleItemSelect(e.target.value)}
                      required
                      disabled={loadingOptions}
                      size={filteredItems.length > 0 ? undefined : undefined}>
                      <option value="">
                        {loadingOptions ? 'Loading items…' : 'Select item…'}
                      </option>
                      {filteredItems.map((i) => (
                        <option key={i.id} value={i.id}>
                          {i.name}
                          {i.sku ? ` — ${i.sku}` : ''}
                          {i.sub_category ? ` (${i.sub_category})` : ''}
                        </option>
                      ))}
                    </Form.Select>
                    {form.requisition_item && (() => {
                      const selected = availableItems.find((i) => i.id === form.requisition_item)
                      return selected ? (
                        <Form.Text className="text-muted">
                          {selected.category} › {selected.sub_category} · Base UOM: {selected.base_uom?.name} ({selected.base_uom?.symbol})
                        </Form.Text>
                      ) : null
                    })()}
                  </Form.Group>
                </div>
              </>
            )}

            {/* ── Locked item display (edit only) ─────────────── */}
            {isEdit && (
              <div className="col-12">
                <div className="p-2 rounded border bg-light">
                  <small className="text-muted d-block mb-1" style={{ fontSize: '0.7rem', textTransform: 'uppercase', fontWeight: 600 }}>Item</small>
                  <span className="fw-medium">{lineItem?.item_name}</span>
                  {lineItem?.item_sku && (
                    <small className="text-muted ms-2">({lineItem.item_sku})</small>
                  )}
                </div>
              </div>
            )}

            {/* ── Item Type ──────────────────────────────────────── */}
            <div className="col-md-6">
              <Form.Group>
                <Form.Label className="fw-medium small">
                  Item Type <span className="text-danger">*</span>
                </Form.Label>
                <Form.Select
                  value={form.requisition_item_type}
                  onChange={(e) => set('requisition_item_type', e.target.value)}
                  required>
                  {ITEM_TYPE_OPTIONS.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </Form.Select>
              </Form.Group>
            </div>

            {/* ── Project Work ───────────────────────────────────── */}
            <div className="col-md-6">
              <Form.Group>
                <Form.Label className="fw-medium small">Project Work</Form.Label>
                <Form.Select
                  value={form.project_work}
                  onChange={(e) => set('project_work', e.target.value)}
                  disabled={loadingOptions}>
                  <option value="">— None —</option>
                  {projectWorks.map((pw) => (
                    <option key={pw.project_work_id} value={pw.project_work_id}>
                      {pw.project_work_name}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </div>

            {/* ── Quantity ───────────────────────────────────────── */}
            <div className="col-md-4">
              <Form.Group>
                <Form.Label className="fw-medium small">
                  Quantity <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="number"
                  min="0.0001"
                  step="any"
                  value={form.requisition_quantity}
                  onChange={(e) => set('requisition_quantity', e.target.value)}
                  required
                  placeholder="0.00"
                />
              </Form.Group>
            </div>

            {/* ── Unit ───────────────────────────────────────────── */}
            <div className="col-md-4">
              <Form.Group>
                <Form.Label className="fw-medium small">
                  Unit <span className="text-danger">*</span>
                </Form.Label>
                <Form.Select
                  value={form.unit}
                  onChange={(e) => set('unit', e.target.value)}
                  required
                  disabled={loadingOptions}>
                  <option value="">
                    {loadingOptions ? 'Loading…' : 'Select unit…'}
                  </option>
                  {uoms.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.symbol})
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </div>

            {/* ── Unit Price ─────────────────────────────────────── */}
            <div className="col-md-4">
              <Form.Group>
                <Form.Label className="fw-medium small">Unit Price</Form.Label>
                <Form.Control
                  type="number"
                  min="0"
                  step="any"
                  value={form.unit_price}
                  onChange={(e) => set('unit_price', e.target.value)}
                  placeholder="0.00"
                />
              </Form.Group>
            </div>

            {/* ── Remarks ────────────────────────────────────────── */}
            <div className="col-12">
              <Form.Group>
                <Form.Label className="fw-medium small">Remarks</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  value={form.requisition_remarks}
                  onChange={(e) => set('requisition_remarks', e.target.value)}
                  placeholder="Line item remarks…"
                />
              </Form.Group>
            </div>

            {/* ── Specification ──────────────────────────────────── */}
            <div className="col-12">
              <Form.Group>
                <Form.Label className="fw-medium small">Specification</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  value={form.specification}
                  onChange={(e) => set('specification', e.target.value)}
                  placeholder="Technical specifications…"
                />
              </Form.Group>
            </div>
          </div>
        </Modal.Body>

        <Modal.Footer>
          <Button variant="light" onClick={onHide} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={!canSubmit}>
            {submitting ? (
              <>
                <Spinner size="sm" className="me-1" />
                Saving…
              </>
            ) : isEdit ? (
              'Update Item'
            ) : (
              'Add Item'
            )}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default AddEditLineItemModal
