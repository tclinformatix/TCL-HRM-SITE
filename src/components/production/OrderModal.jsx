'use client'

import { useEffect, useState } from 'react'
import { Form, Row } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { Field, Section } from '@/components/sales/SalesDocumentModal'
import { showToast } from '@/utils/toast'
import { productionOrderApi } from './productionApi'
import { ORDER_SOURCES } from './productionHelpers'

const today = () => new Date().toISOString().slice(0, 10)
const EMPTY = { item: '', quantity: '', warehouse: '', cost_center: '', planned_start: '', planned_end: '', source: 'MANUAL', remarks: '' }

/**
 * Create / edit a draft production order. The BOM in force for the item and its routing are snapshotted
 * by the ERP; the plant store and cost center default from the routing's first work center when left blank.
 * `salesOrderLine` makes it a make-to-order order for that line (item fixed, quantity defaults to what is open).
 */
const OrderModal = ({ show, onHide, companyId, orderId, salesOrderLine, onSaved }) => {
  const isEdit = Boolean(orderId)
  const [form, setForm] = useState(EMPTY)
  const [lookups, setLookups] = useState({})
  const [fixedItem, setFixedItem] = useState(false)
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))

  useEffect(() => {
    if (!show || !companyId) return
    let cancelled = false
    ;(async () => {
      setLoading(true)
      try {
        const [lookupRes, detailRes] = await Promise.all([productionOrderApi.lookups(companyId), isEdit ? productionOrderApi.detail(orderId) : null])
        if (cancelled) return
        setLookups(lookupRes?.data || {})
        const doc = detailRes?.data
        if (doc) {
          setForm({ ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, doc[k] == null ? '' : String(doc[k])])), quantity: String(Number(doc.quantity)) })
          setFixedItem(Boolean(doc.sales_order_line))
        } else {
          setForm({ ...EMPTY, planned_start: today(), item: salesOrderLine?.item || '', source: salesOrderLine ? 'SALES_ORDER' : 'MANUAL' })
          setFixedItem(Boolean(salesOrderLine))
        }
      } catch (err) {
        showToast(err.message || 'Failed to load the production order', 'danger')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => { cancelled = true }
  }, [show, companyId, orderId, isEdit, salesOrderLine])

  const items = lookups.items || []
  const item = items.find((i) => i.id === form.item)

  const handleSubmit = async () => {
    if (!form.item) return showToast('Choose the item to make.', 'warning')
    if (item && !item.bom) return showToast(`${item.name} has no approved BOM in force.`, 'warning')
    if (!salesOrderLine && !(Number(form.quantity) > 0)) return showToast('The quantity must be above zero.', 'warning')
    const payload = {
      company: companyId,
      quantity: form.quantity || undefined,
      warehouse: form.warehouse || null,
      cost_center: form.cost_center || null,
      planned_start: form.planned_start || undefined,
      planned_end: form.planned_end || null,
      remarks: form.remarks,
    }
    if (!fixedItem) Object.assign(payload, { item: form.item, source: form.source })
    setSubmitting(true)
    try {
      let res
      if (isEdit) res = await productionOrderApi.update(orderId, payload)
      else if (salesOrderLine) res = await productionOrderApi.fromSalesLine({ ...payload, sales_order_line: salesOrderLine.id })
      else res = await productionOrderApi.create(payload)
      showToast(res?.message || 'Saved', 'success')
      onSaved?.(res?.data)
    } catch (err) {
      showToast(err.message || 'Save failed', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const pick = (options, value, onChange, placeholder, props = {}) => (
    <UniversalSearchableDropdown options={options} value={value ? String(value) : ''} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} showIcon={false} {...props} />
  )

  return (
    <AppModal show={show} onHide={onHide} title={isEdit ? 'Edit Production Order' : 'New Production Order'} size="lg"
      onSubmit={handleSubmit} submitLabel={isEdit ? 'Save Changes' : 'Create Order'} submitting={submitting} loading={loading}>
      <Row className="g-3">
        <Section title="Production Order" icon="solar:factory-broken" />
        <Field label="Make" required md={6} hint={item?.bom ? `BOM ${item.bom.code} v${item.bom.version} (batch ${Number(item.bom.output_quantity)} ${item.base_uom_symbol})` : 'Only producible items with an approved BOM.'}>
          {pick(items.map((i) => ({ value: i.id, label: `${i.name} (${i.sku})` })), form.item, (v) => set('item', v), 'Select item', { disabled: fixedItem })}
        </Field>
        <Field label={`Quantity${item ? ` (${item.base_uom_symbol})` : ''}`} required={!salesOrderLine} md={3}
          hint={salesOrderLine ? 'Blank = what the line still needs.' : undefined}>
          <Form.Control size="sm" type="number" min="0" step="0.001" value={form.quantity} onChange={(e) => set('quantity', e.target.value)} />
        </Field>
        <Field label="Source" md={3}>
          {pick(ORDER_SOURCES.filter((s) => (fixedItem ? s.value === 'SALES_ORDER' : s.value !== 'SALES_ORDER')), form.source, (v) => set('source', v), 'Source', { disabled: fixedItem })}
        </Field>
        <Field label="Plant Store" md={6} hint="Components come from here and output goes here. Blank = the first work center's store.">
          {pick((lookups.warehouses || []).map((w) => ({ value: w.id, label: `${w.name} (${w.code})` })), form.warehouse, (v) => set('warehouse', v), 'Default')}
        </Field>
        <Field label="Cost Center" md={6} hint="WIP vouchers are booked here. Blank = the first work center's.">
          {pick((lookups.cost_centers || []).map((c) => ({ value: String(c.id), label: c.name })), form.cost_center, (v) => set('cost_center', v), 'Default')}
        </Field>
        <Field label="Planned Start" required md={3}><Form.Control size="sm" type="date" value={form.planned_start} onChange={(e) => set('planned_start', e.target.value)} /></Field>
        <Field label="Planned End" md={3}><Form.Control size="sm" type="date" value={form.planned_end} onChange={(e) => set('planned_end', e.target.value)} /></Field>
        <Field label="Remarks" md={6}><Form.Control size="sm" value={form.remarks} onChange={(e) => set('remarks', e.target.value)} /></Field>
      </Row>
    </AppModal>
  )
}

export default OrderModal
