'use client'

import { useState, useEffect, useCallback } from 'react'
import { Row, Col, Form, Button, Table, Badge } from 'react-bootstrap'
import { vendorApi } from '../utils/vendorApi'
import { CAPABILITY_TYPES, capabilityTypeLabel } from '../utils/helper'

/**
 * Tag what a vendor can deliver: catalogue Items, Item Categories/Sub-categories,
 * Services, or free-form custom capabilities — with optional one-way sync into
 * the inventory-side ItemSupplier link.
 */
const VendorCapabilitiesTab = ({ vendorId, companyId, capabilities, onChanged, showAlert }) => {
  const [items, setItems] = useState([])
  const [services, setServices] = useState([])
  const [categories, setCategories] = useState([])
  const [subCategories, setSubCategories] = useState([])

  const [form, setForm] = useState({
    capability_type: 'ITEM', item: '', item_category: '', item_sub_category: '',
    custom_label: '', is_preferred: false, lead_time_days: '', price: '', notes: '',
    sync_to_item_supplier: false,
  })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    ;(async () => {
      try {
        const [allItems, svc, cats] = await Promise.all([
          vendorApi.lookups.items(companyId, {}),
          vendorApi.lookups.items(companyId, { isService: true }),
          vendorApi.lookups.categories(companyId),
        ])
        setItems(Array.isArray(allItems) ? allItems : [])
        setServices(Array.isArray(svc) ? svc : [])
        setCategories(cats?.categories || [])
        setSubCategories(cats?.sub_categories || [])
      } catch (err) {
        showAlert(err.message || 'Failed to load lookups', 'danger')
      }
    })()
  }, [companyId, showAlert])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const buildPayload = useCallback(() => {
    const p = {
      capability_type: form.capability_type,
      is_preferred: form.is_preferred,
      lead_time_days: form.lead_time_days || null,
      price: form.price || null,
      notes: form.notes || '',
      sync_to_item_supplier: form.sync_to_item_supplier,
    }
    if (form.capability_type === 'ITEM' || form.capability_type === 'SERVICE') p.item = form.item
    if (form.capability_type === 'ITEM_CATEGORY') p.item_category = form.item_category
    if (form.capability_type === 'ITEM_SUBCATEGORY') p.item_sub_category = form.item_sub_category
    if (form.capability_type === 'CUSTOM') p.custom_label = form.custom_label
    return p
  }, [form])

  const onAdd = async () => {
    setSaving(true)
    try {
      await vendorApi.vendors.addCapability(vendorId, companyId, buildPayload())
      showAlert('Capability added', 'success')
      setForm((f) => ({ ...f, item: '', item_category: '', item_sub_category: '', custom_label: '', notes: '', price: '', lead_time_days: '' }))
      onChanged?.()
    } catch (err) {
      showAlert(err.message || 'Add failed', 'danger')
    } finally {
      setSaving(false)
    }
  }

  const onRemove = async (capabilityId) => {
    try {
      await vendorApi.vendors.removeCapability(vendorId, companyId, capabilityId)
      showAlert('Capability removed', 'success')
      onChanged?.()
    } catch (err) {
      showAlert(err.message || 'Remove failed', 'danger')
    }
  }

  const t = form.capability_type

  return (
    <div>
      <Table size="sm" className="mb-4">
        <thead>
          <tr><th>Type</th><th>Target</th><th>Preferred</th><th>Lead time</th><th>Price</th><th className="text-end">Action</th></tr>
        </thead>
        <tbody>
          {capabilities.length === 0 && <tr><td colSpan={6} className="text-muted text-center py-3">No capabilities tagged.</td></tr>}
          {capabilities.map((c) => (
            <tr key={c.id}>
              <td><Badge bg="primary">{capabilityTypeLabel(c.capability_type)}</Badge></td>
              <td>{c.target_label || c.custom_label || '—'}{c.item_sku && <span className="small text-muted"> ({c.item_sku})</span>}</td>
              <td>{c.is_preferred ? <Badge bg="success">Yes</Badge> : '—'}</td>
              <td>{c.lead_time_days ?? '—'}</td>
              <td>{c.price ?? '—'}</td>
              <td className="text-end"><Button size="sm" variant="outline-danger" onClick={() => onRemove(c.id)}>Remove</Button></td>
            </tr>
          ))}
        </tbody>
      </Table>

      <div className="border rounded p-3 bg-light-subtle">
        <h6 className="mb-3">Add capability</h6>
        <Row className="g-2">
          <Col md={3}>
            <Form.Label>Type</Form.Label>
            <Form.Select value={t} onChange={(e) => set('capability_type', e.target.value)}>
              {CAPABILITY_TYPES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </Form.Select>
          </Col>

          {t === 'ITEM' && (
            <Col md={5}>
              <Form.Label>Item</Form.Label>
              <Form.Select value={form.item} onChange={(e) => set('item', e.target.value)}>
                <option value="">— select —</option>
                {items.map((i) => <option key={i.id} value={i.id}>{i.name} ({i.sku})</option>)}
              </Form.Select>
            </Col>
          )}
          {t === 'SERVICE' && (
            <Col md={5}>
              <Form.Label>Service (item)</Form.Label>
              <Form.Select value={form.item} onChange={(e) => set('item', e.target.value)}>
                <option value="">— select —</option>
                {services.map((i) => <option key={i.id} value={i.id}>{i.name} ({i.sku})</option>)}
              </Form.Select>
            </Col>
          )}
          {t === 'ITEM_CATEGORY' && (
            <Col md={5}>
              <Form.Label>Category</Form.Label>
              <Form.Select value={form.item_category} onChange={(e) => set('item_category', e.target.value)}>
                <option value="">— select —</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Form.Select>
            </Col>
          )}
          {t === 'ITEM_SUBCATEGORY' && (
            <Col md={5}>
              <Form.Label>Sub-category</Form.Label>
              <Form.Select value={form.item_sub_category} onChange={(e) => set('item_sub_category', e.target.value)}>
                <option value="">— select —</option>
                {subCategories.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </Form.Select>
            </Col>
          )}
          {t === 'CUSTOM' && (
            <Col md={5}>
              <Form.Label>Custom capability</Form.Label>
              <Form.Control value={form.custom_label} onChange={(e) => set('custom_label', e.target.value)} placeholder="e.g. Site clearing" />
            </Col>
          )}

          <Col md={2}>
            <Form.Label>Lead time (days)</Form.Label>
            <Form.Control type="number" value={form.lead_time_days} onChange={(e) => set('lead_time_days', e.target.value)} />
          </Col>
          <Col md={2}>
            <Form.Label>Price</Form.Label>
            <Form.Control type="number" step="0.001" value={form.price} onChange={(e) => set('price', e.target.value)} />
          </Col>
        </Row>
        <Row className="g-2 mt-1 align-items-center">
          <Col md={4}>
            <Form.Check label="Preferred" checked={form.is_preferred} onChange={(e) => set('is_preferred', e.target.checked)} />
          </Col>
          {(t === 'ITEM' || t === 'SERVICE') && (
            <Col md={4}>
              <Form.Check label="Sync to Item Supplier link" checked={form.sync_to_item_supplier} onChange={(e) => set('sync_to_item_supplier', e.target.checked)} />
            </Col>
          )}
        </Row>
        <div className="mt-3">
          <Button variant="primary" size="sm" onClick={onAdd} disabled={saving}>{saving ? 'Saving…' : 'Add Capability'}</Button>
        </div>
      </div>
    </div>
  )
}

export default VendorCapabilitiesTab
