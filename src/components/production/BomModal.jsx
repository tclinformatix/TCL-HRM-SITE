'use client'

import { useEffect, useMemo, useState } from 'react'
import { Col, Form, Row, Table } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { Field, Section } from '@/components/sales/SalesDocumentModal'
import { showToast } from '@/utils/toast'
import { bomApi } from './productionApi'
import { ISSUE_METHODS, OUTPUT_TYPES, grossQuantity, mainCostShare } from './productionHelpers'

const EMPTY = { name: '', item: '', output_quantity: '1', output_uom: '', routing: '', is_default: true, valid_from: '', remarks: '' }
const EMPTY_COMPONENT = { item: '', quantity: '', uom: '', scrap_percent: '0', issue_method: 'MANUAL', operation_sequence: '', notes: '' }
const EMPTY_OUTPUT = { item: '', output_type: 'BY_PRODUCT', quantity: '', uom: '', cost_share_percent: '0', recovery_unit_value: '0' }

const toRow = (line) => ({
  ...line,
  item_label: `${line.item_name} (${line.item_sku})`,
  ...Object.fromEntries(['quantity', 'scrap_percent', 'cost_share_percent', 'recovery_unit_value'].filter((k) => k in line).map((k) => [k, String(line[k])])),
  operation_sequence: line.operation_sequence == null ? '' : String(line.operation_sequence),
})

/** Create / edit a draft BOM: header, components and co-/by-products (both replaced on save). */
const BomModal = ({ show, onHide, companyId, bomId, onSaved }) => {
  const isEdit = Boolean(bomId)
  const [form, setForm] = useState(EMPTY)
  const [components, setComponents] = useState([])
  const [outputs, setOutputs] = useState([])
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
        const [lookupRes, detailRes] = await Promise.all([bomApi.lookups(companyId), isEdit ? bomApi.detail(bomId) : null])
        if (cancelled) return
        setLookups(lookupRes?.data || {})
        const doc = detailRes?.data
        if (doc) {
          setForm({ ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, doc[k] ?? ''])), output_quantity: String(doc.output_quantity), routing: doc.routing || '' })
          setVersion(doc.version)
          setComponents(doc.components.map(toRow))
          setOutputs(doc.outputs.map(toRow))
        } else {
          setForm({ ...EMPTY, valid_from: new Date().toISOString().slice(0, 10) })
          setVersion(1)
          setComponents([{ ...EMPTY_COMPONENT }])
          setOutputs([])
        }
      } catch (err) {
        showToast(err.message || 'Failed to load BOM', 'danger')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => { cancelled = true }
  }, [show, companyId, bomId, isEdit])

  useEffect(() => {
    if (!show || !companyId) return
    const timer = setTimeout(() => bomApi.items(companyId, search).then((r) => setItems(r?.data || [])).catch(() => setItems([])), 250)
    return () => clearTimeout(timer)
  }, [show, companyId, search])

  const itemOptions = useMemo(() => {
    const list = items.map((i) => ({ value: i.id, label: `${i.name} (${i.sku})`, uom: i.base_uom }))
    ;[...components, ...outputs].forEach((l) => { if (l.item && !list.some((o) => o.value === l.item)) list.push({ value: l.item, label: l.item_label || l.item, uom: l.uom }) })
    return list
  }, [items, components, outputs])
  const uoms = (lookups.uoms || []).map((u) => ({ value: String(u.id), label: u.symbol }))
  const producible = (lookups.producible_items || []).map((i) => ({ value: i.id, label: `${i.name} (${i.sku})`, uom: i.base_uom }))
  const routings = (lookups.routings || []).filter((r) => !r.item || r.item === form.item)
  const sequences = (routings.find((r) => r.id === form.routing)?.operations || []).map((o) => ({ value: String(o.sequence), label: `${o.sequence} · ${o.name}` }))
  const share = mainCostShare(outputs)
  const fixed = version > 1

  const editor = (setList) => (index, patch) => setList((list) => list.map((l, i) => (i === index ? { ...l, ...patch } : l)))
  const setComponent = editor(setComponents)
  const setOutput = editor(setOutputs)
  const pickItem = (setLine, index) => (e) => {
    const option = itemOptions.find((o) => o.value === e.target.value)
    setLine(index, { item: e.target.value, item_label: option?.label, uom: option?.uom || '' })
    setSearch('')
  }

  const handleSubmit = async () => {
    if (!form.name.trim()) return showToast('Name the BOM.', 'warning')
    if (!form.item) return showToast('Choose the item this BOM makes.', 'warning')
    if (!(Number(form.output_quantity) > 0)) return showToast('The output quantity must be above zero.', 'warning')
    const rows = components.filter((c) => c.item)
    if (rows.some((c) => !(Number(c.quantity) > 0))) return showToast('Every component needs a quantity above zero.', 'warning')
    const outs = outputs.filter((o) => o.item)
    if (outs.some((o) => !(Number(o.quantity) > 0))) return showToast('Every co-/by-product needs a quantity above zero.', 'warning')
    if (share <= 0) return showToast('Co-product cost shares must leave part of the cost for the main product.', 'warning')
    const payload = {
      company: companyId,
      name: form.name,
      output_quantity: form.output_quantity,
      output_uom: form.output_uom || undefined,
      routing: form.routing || null,
      is_default: form.is_default,
      valid_from: form.valid_from,
      remarks: form.remarks,
      components: rows.map(({ item, quantity, uom, scrap_percent, issue_method, operation_sequence, notes }) => ({
        item,
        quantity,
        uom: uom || undefined,
        scrap_percent: scrap_percent || 0,
        issue_method,
        operation_sequence: operation_sequence === '' ? null : Number(operation_sequence),
        notes: notes || '',
      })),
      outputs: outs.map(({ item, output_type, quantity, uom, cost_share_percent, recovery_unit_value }) => ({
        item, output_type, quantity, uom: uom || undefined, cost_share_percent: cost_share_percent || 0, recovery_unit_value: recovery_unit_value || 0,
      })),
    }
    if (!fixed) payload.item = form.item
    setSubmitting(true)
    try {
      const res = isEdit ? await bomApi.update(bomId, payload) : await bomApi.create(payload)
      showToast(res?.message || 'Saved', 'success')
      onSaved?.(res?.data)
    } catch (err) {
      showToast(err.message || 'Save failed', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const remove = (setList, i, label) => (
    <button type="button" className="btn btn-link text-danger p-0" aria-label={label} onClick={() => setList((l) => l.filter((_, idx) => idx !== i))}>
      <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
    </button>
  )
  const num = (value, onChange, props = {}) => <Form.Control size="sm" type="number" min="0" step="0.001" value={value} onChange={(e) => onChange(e.target.value)} {...props} />
  const pick = (options, value, onChange, placeholder, props = {}) => (
    <UniversalSearchableDropdown options={options} value={value ? String(value) : ''} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} showIcon={false} {...props} />
  )

  return (
    <AppModal show={show} onHide={onHide} title={isEdit ? `Edit BOM${fixed ? ` — v${version}` : ''}` : 'New BOM'} size="xl"
      onSubmit={handleSubmit} submitLabel={isEdit ? 'Save Changes' : 'Create BOM'} submitting={submitting} loading={loading}>
      <Row className="g-3">
        <Section title="Bill of Material" icon="solar:layers-minimalistic-broken" />
        <Field label="Name" required md={4}><Form.Control size="sm" value={form.name} onChange={(e) => set('name', e.target.value)} /></Field>
        <Field label="Makes" required md={4} hint={fixed ? 'Fixed for later versions.' : 'Only items marked producible.'}>
          {pick(producible, form.item, (v) => { set('item', v); set('output_uom', producible.find((p) => p.value === v)?.uom || ''); set('routing', '') }, 'Select item', { disabled: fixed })}
        </Field>
        <Field label="Batch Output" required md={2}>{num(form.output_quantity, (v) => set('output_quantity', v))}</Field>
        <Field label="Unit" md={2}>{pick(uoms, form.output_uom, (v) => set('output_uom', v), 'Base unit')}</Field>
        <Field label="Routing" md={4} hint="Operations and work centers the batch passes through.">
          {pick(routings.map((r) => ({ value: r.id, label: `${r.name} (${r.code})` })), form.routing, (v) => set('routing', v), 'No routing', { disabled: !form.item })}
        </Field>
        <Field label="Valid From" required md={2}><Form.Control size="sm" type="date" value={form.valid_from} onChange={(e) => set('valid_from', e.target.value)} /></Field>
        <Field label="Default" md={2} hint="Production uses the default BOM.">
          <Form.Check type="switch" id="bom-default" label={form.is_default ? 'Default' : 'Alternate'} checked={form.is_default} onChange={(e) => set('is_default', e.target.checked)} />
        </Field>
        <Field label="Remarks" md={4}><Form.Control size="sm" value={form.remarks} onChange={(e) => set('remarks', e.target.value)} /></Field>

        <Section title="Components" icon="solar:box-broken" />
        <Col xs={12}>
          <div className="table-responsive">
            <Table bordered size="sm" className="align-middle fs-13 mb-2">
              <thead className="table-light">
                <tr><th style={{ minWidth: 240 }}>Item</th><th style={{ width: 120 }}>Quantity</th><th style={{ width: 110 }}>Unit</th><th style={{ width: 100 }}>Scrap %</th><th style={{ width: 110 }} className="text-end">Gross</th><th style={{ minWidth: 170 }}>Issue</th><th style={{ minWidth: 160 }}>At Operation</th><th style={{ width: 40 }} /></tr>
              </thead>
              <tbody>
                {components.map((c, i) => (
                  <tr key={i}>
                    <td>{pick(itemOptions, c.item, () => {}, 'Search item', { onSearchChange: setSearch, onChange: pickItem(setComponent, i) })}</td>
                    <td>{num(c.quantity, (v) => setComponent(i, { quantity: v }))}</td>
                    <td>{pick(uoms, c.uom, (v) => setComponent(i, { uom: v }), 'Base')}</td>
                    <td>{num(c.scrap_percent, (v) => setComponent(i, { scrap_percent: v }), { max: 99, step: '0.01' })}</td>
                    <td className="text-end font-monospace">{grossQuantity(c.quantity, c.scrap_percent).toFixed(3)}</td>
                    <td>{pick(ISSUE_METHODS, c.issue_method, (v) => setComponent(i, { issue_method: v }), 'Issue')}</td>
                    <td>{pick(sequences, c.operation_sequence, (v) => setComponent(i, { operation_sequence: v }), 'Start', { disabled: !sequences.length })}</td>
                    <td className="text-center">{remove(setComponents, i, 'Remove component')}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
          <AppButton size="sm" variant="soft-primary" icon="solar:add-circle-broken" onClick={() => setComponents((l) => [...l, { ...EMPTY_COMPONENT }])}>Add Component</AppButton>
          <div className="text-muted fs-12 mt-2">Quantities are per batch output. A producible component is made from its own default BOM.</div>
        </Col>

        <Section title="Co-products & By-products" icon="solar:share-circle-broken" />
        <Col xs={12}>
          {outputs.length > 0 && (
            <div className="table-responsive">
              <Table bordered size="sm" className="align-middle fs-13 mb-2">
                <thead className="table-light">
                  <tr><th style={{ minWidth: 240 }}>Item</th><th style={{ minWidth: 150 }}>Type</th><th style={{ width: 120 }}>Quantity</th><th style={{ width: 110 }}>Unit</th><th style={{ width: 140 }}>Cost Share %</th><th style={{ width: 150 }}>Recovery / unit</th><th style={{ width: 40 }} /></tr>
                </thead>
                <tbody>
                  {outputs.map((o, i) => (
                    <tr key={i}>
                      <td>{pick(itemOptions, o.item, () => {}, 'Search item', { onSearchChange: setSearch, onChange: pickItem(setOutput, i) })}</td>
                      <td>{pick(OUTPUT_TYPES, o.output_type, (v) => setOutput(i, { output_type: v }), 'Type')}</td>
                      <td>{num(o.quantity, (v) => setOutput(i, { quantity: v }))}</td>
                      <td>{pick(uoms, o.uom, (v) => setOutput(i, { uom: v }), 'Base')}</td>
                      <td>{num(o.cost_share_percent, (v) => setOutput(i, { cost_share_percent: v }), { disabled: o.output_type !== 'CO_PRODUCT', max: 100, step: '0.01' })}</td>
                      <td>{num(o.recovery_unit_value, (v) => setOutput(i, { recovery_unit_value: v }), { disabled: o.output_type !== 'BY_PRODUCT' })}</td>
                      <td className="text-center">{remove(setOutputs, i, 'Remove output')}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          )}
          <div className="d-flex align-items-center gap-3">
            <AppButton size="sm" variant="soft-primary" icon="solar:add-circle-broken" onClick={() => setOutputs((l) => [...l, { ...EMPTY_OUTPUT }])}>Add Output</AppButton>
            <span className={`fs-12 ${share > 0 ? 'text-muted' : 'text-danger'}`}>Main product carries {share.toFixed(2)}% of the batch cost.</span>
          </div>
          <div className="text-muted fs-12 mt-2">Co-products share the batch cost by their %. By-products are valued at their recovery value, which is taken off the batch cost.</div>
        </Col>
      </Row>
    </AppModal>
  )
}

export default BomModal
