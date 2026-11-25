'use client'

import { useEffect, useMemo, useState } from 'react'
import { Col, Form, Row, Table } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { showToast } from '@/utils/toast'
import { Field, Section } from './SalesDocumentModal'
import { priceListApi } from './salesApi'
import { PRICE_LIST_KINDS } from './salesHelpers'

const EMPTY = { name: '', kind: 'SALES', currency: '', scope: 'company', customer: '', customer_group: '', priority: '10', valid_from: '', valid_to: '', notes: '' }
const EMPTY_LINE = { item: '', min_quantity: '0', unit_price: '', discount_percent: '0' }
const opts = (rows, value, label) => (rows || []).map((r) => ({ value: String(r[value]), label: typeof label === 'function' ? label(r) : r[label] }))

/** Create / edit a draft price list: header, scope and the quantity-break lines (replaced on save). */
const PriceListModal = ({ show, onHide, companyId, priceListId, onSaved }) => {
  const isEdit = Boolean(priceListId)
  const [form, setForm] = useState(EMPTY)
  const [lines, setLines] = useState([])
  const [version, setVersion] = useState(1)
  const [lookups, setLookups] = useState({})
  const [items, setItems] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))

  useEffect(() => {
    if (!show || !companyId) return
    let cancelled = false
    ;(async () => {
      setLoading(true)
      try {
        const [lookupRes, detailRes] = await Promise.all([priceListApi.lookups(companyId), isEdit ? priceListApi.detail(priceListId) : null])
        if (cancelled) return
        setLookups(lookupRes?.data || {})
        const doc = detailRes?.data
        if (doc) {
          setForm({
            ...EMPTY,
...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, doc[k] ?? ''])),
scope: doc.scope,
            customer: doc.customer || '',
customer_group: doc.customer_group || '',
currency: doc.currency || '',
valid_to: doc.valid_to || '',
          })
          setVersion(doc.version)
          setLines(doc.lines.map((l) => ({
 item: l.item,
item_label: `${l.item_name} (${l.item_sku})`,
uom_symbol: l.uom_symbol,
            min_quantity: String(l.min_quantity),
unit_price: String(l.unit_price),
discount_percent: String(l.discount_percent) 
})))
        } else {
          setForm({ ...EMPTY, valid_from: new Date().toISOString().slice(0, 10) })
          setVersion(1)
          setLines([{ ...EMPTY_LINE }])
        }
      } catch (err) {
        showToast(err.message || 'Failed to load price list', 'danger')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => { cancelled = true }
  }, [show, companyId, priceListId, isEdit])

  useEffect(() => {
    if (!show || !companyId) return
    const timer = setTimeout(() => priceListApi.items(companyId, search).then((r) => setItems(r?.data || [])).catch(() => setItems([])), 250)
    return () => clearTimeout(timer)
  }, [show, companyId, search])

  const itemOptions = useMemo(() => {
    const list = items.map((i) => ({ value: i.id, label: `${i.name} (${i.sku})` }))
    lines.forEach((l) => { if (l.item && !list.some((o) => o.value === l.item)) list.push({ value: l.item, label: l.item_label || l.item }) })
    return list
  }, [items, lines])

  const setLine = (index, patch) => setLines((list) => list.map((l, i) => (i === index ? { ...l, ...patch } : l)))
  const fixed = version > 1

  const handleSubmit = async () => {
    if (!form.name.trim()) return showToast('Name the price list.', 'warning')
    if (!form.valid_from) return showToast('Give the start date.', 'warning')
    if (form.scope === 'customer' && !form.customer) return showToast('Choose the customer.', 'warning')
    if (form.scope === 'group' && !form.customer_group) return showToast('Choose the customer group.', 'warning')
    const rows = lines.filter((l) => l.item)
    if (rows.some((l) => l.unit_price === '')) return showToast('Every line needs a price.', 'warning')
    const payload = {
      company: companyId,
name: form.name,
kind: form.kind,
currency: form.currency || null,
priority: form.priority || 10,
      customer: form.scope === 'customer' ? form.customer : null,
customer_group: form.scope === 'group' ? form.customer_group : null,
      valid_from: form.valid_from,
valid_to: form.valid_to || null,
notes: form.notes,
      lines: rows.map(({ item, min_quantity, unit_price, discount_percent }) => ({ item, min_quantity: min_quantity || 0, unit_price, discount_percent: discount_percent || 0 })),
    }
    if (fixed) ['kind', 'currency', 'customer', 'customer_group'].forEach((k) => delete payload[k])
    setSubmitting(true)
    try {
      const res = isEdit ? await priceListApi.update(priceListId, payload) : await priceListApi.create(payload)
      showToast(res?.message || 'Saved', 'success')
      onSaved?.(res?.data)
    } catch (err) {
      showToast(err.message || 'Save failed', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const dd = (key, list, placeholder, disabled) => (
    <UniversalSearchableDropdown options={list} value={form[key] ? String(form[key]) : ''} onChange={(e) => set(key, e.target.value)}
      placeholder={placeholder} showIcon={false} disabled={disabled} />
  )

  return (
    <AppModal show={show} onHide={onHide} title={isEdit ? `Edit Price List${fixed ? ` — v${version}` : ''}` : 'New Price List'} size="xl"
      onSubmit={handleSubmit} submitLabel={isEdit ? 'Save Changes' : 'Create Price List'} submitting={submitting} loading={loading}>
      <Row className="g-3">
        <Section title="Price List" icon="solar:tag-price-broken" />
        <Field label="Name" required md={6}><Form.Control size="sm" value={form.name} onChange={(e) => set('name', e.target.value)} /></Field>
        <Field label="Kind" required md={3}>{dd('kind', PRICE_LIST_KINDS, 'Kind', fixed)}</Field>
        <Field label="Currency" md={3}>{dd('currency', opts(lookups.currencies, 'id', 'code'), 'Base currency', fixed)}</Field>
        <Field label="Applies To" required md={3}>
          {dd('scope', [{ value: 'company', label: 'Every customer' }, { value: 'group', label: 'A customer group' }, { value: 'customer', label: 'One customer' }], 'Scope', fixed)}
        </Field>
        {form.scope === 'group' && <Field label="Customer Group" required md={3}>{dd('customer_group', opts(lookups.customer_groups, 'id', 'name'), 'Select group', fixed)}</Field>}
        {form.scope === 'customer' && <Field label="Customer" required md={3}>{dd('customer', opts(lookups.customers, 'id', (c) => `${c.customer_name} (${c.customer_code})`), 'Select customer', fixed)}</Field>}
        <Field label="Priority" md={2} hint="Lower wins on a tie.">
          <Form.Control size="sm" type="number" min="0" value={form.priority} onChange={(e) => set('priority', e.target.value)} />
        </Field>
        <Field label="Valid From" required md={2}><Form.Control size="sm" type="date" value={form.valid_from} onChange={(e) => set('valid_from', e.target.value)} /></Field>
        <Field label="Valid To" md={2}><Form.Control size="sm" type="date" value={form.valid_to} onChange={(e) => set('valid_to', e.target.value)} /></Field>
        <Field label="Notes" md={12}><Form.Control size="sm" as="textarea" rows={2} value={form.notes} onChange={(e) => set('notes', e.target.value)} /></Field>

        <Section title="Prices" icon="solar:list-check-broken" />
        <Col xs={12}>
          <div className="table-responsive">
            <Table bordered size="sm" className="align-middle fs-13 mb-2">
              <thead className="table-light">
                <tr><th style={{ minWidth: 260 }}>Item</th><th style={{ width: 140 }}>From Quantity</th><th style={{ width: 150 }}>Unit Price</th><th style={{ width: 110 }}>Std. Disc %</th><th style={{ width: 40 }} /></tr>
              </thead>
              <tbody>
                {lines.map((line, i) => (
                  <tr key={i}>
                    <td>
                      <UniversalSearchableDropdown options={itemOptions} value={line.item} onSearchChange={setSearch} showIcon={false} placeholder="Search item"
                        onChange={(e) => { setLine(i, { item: e.target.value, item_label: itemOptions.find((o) => o.value === e.target.value)?.label }); setSearch('') }} />
                    </td>
                    <td><Form.Control size="sm" type="number" min="0" step="0.001" value={line.min_quantity} onChange={(e) => setLine(i, { min_quantity: e.target.value })} /></td>
                    <td><Form.Control size="sm" type="number" min="0" step="0.001" value={line.unit_price} onChange={(e) => setLine(i, { unit_price: e.target.value })} /></td>
                    <td><Form.Control size="sm" type="number" min="0" max="100" step="0.01" value={line.discount_percent} onChange={(e) => setLine(i, { discount_percent: e.target.value })} /></td>
                    <td className="text-center">
                      <button type="button" className="btn btn-link text-danger p-0" aria-label="Remove price" onClick={() => setLines((l) => l.filter((_, idx) => idx !== i))}>
                        <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
          <AppButton size="sm" variant="soft-primary" icon="solar:add-circle-broken" onClick={() => setLines((l) => [...l, { ...EMPTY_LINE }])}>Add Price</AppButton>
          <div className="text-muted fs-12 mt-2">Prices are per the item&apos;s sale unit. Add the same item again with a higher &ldquo;From Quantity&rdquo; for a quantity break.</div>
        </Col>
      </Row>
    </AppModal>
  )
}

export default PriceListModal
