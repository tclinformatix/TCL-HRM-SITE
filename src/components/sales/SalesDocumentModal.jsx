'use client'

import { useEffect, useMemo, useState } from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import CustomerPicker from '@/components/form/CustomerPicker'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { erpGet } from '@/utils/erpHttp'
import { showToast } from '@/utils/toast'
import SalesLinesEditor, { EMPTY_LINE, lineToRow, rowsToPayload } from './SalesLinesEditor'

const today = () => new Date().toISOString().slice(0, 10)

const HEADER = {
  customer: '',
document_date: '',
payment_term: '',
price_list: '',
salesperson: '',
ship_to: '',
project: '',
  customer_reference: '',
header_discount_percent: '',
header_discount_amount: '',
notes: '',
terms: '',
}

export const Section = ({ title, icon }) => (
  <Col xs={12}>
    <div className="d-flex align-items-center gap-2 border-bottom pb-1 mb-1 mt-2">
      <IconifyIcon icon={icon} className="text-primary fs-18" />
      <h6 className="text-primary mb-0 fw-bold">{title}</h6>
    </div>
  </Col>
)

export const Field = ({ label, required, md = 4, children, hint }) => (
  <Col md={md}>
    <Form.Group>
      <Form.Label className="text-dark fs-12 mb-1 fw-semibold">
        {label} {required && <span className="text-danger">*</span>}
      </Form.Label>
      {children}
      {hint && <Form.Text className="text-muted fs-11">{hint}</Form.Text>}
    </Form.Group>
  </Col>
)

const opts = (rows, value, label) => (rows || []).map((r) => ({ value: String(r[value]), label: typeof label === 'function' ? label(r) : r[label] }))

/**
 * Create / edit a quotation or sales order: header, customer-driven defaults and the priced lines.
 * `extraFields` adds document-specific header fields (`{key, initial}`), rendered by `renderExtra`;
 * `lineExtras` are extra line keys (e.g. warehouse) rendered through `extraColumns`.
 */
const SalesDocumentModal = ({
  show, onHide, companyId, api, documentId, title, submitLabel, onSaved, kind = 'SALES',
  extraFields = [], renderExtra, lineExtras = [], extraColumns, lockCustomer = false, validate,
}) => {
  const isEdit = Boolean(documentId)
  const [form, setForm] = useState(HEADER)
  const [rows, setRows] = useState([])
  const [lookups, setLookups] = useState({})
  const [addresses, setAddresses] = useState([])
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))
  // A sales order's type decides which kind of price list prices it.
  const priceKind = typeof kind === 'function' ? kind(form) : kind
  const extraKeys = extraFields.map((f) => f.key)

  useEffect(() => {
    if (!show || !companyId) return
    let cancelled = false
    ;(async () => {
      setLoading(true)
      try {
        const [lookupRes, detailRes] = await Promise.all([api.lookups(companyId), isEdit ? api.detail(documentId) : null])
        if (cancelled) return
        setLookups(lookupRes?.data || {})
        const doc = detailRes?.data
        const initialExtra = Object.fromEntries(extraFields.map((f) => [f.key, f.initial ?? '']))
        if (doc) {
          setForm({ ...HEADER, ...initialExtra, ...Object.fromEntries([...Object.keys(HEADER), ...extraKeys].map((k) => [k, doc[k] ?? ''])) })
          setRows((doc.lines || []).map((l) => lineToRow(l, lineExtras)))
        } else {
          setForm({ ...HEADER, ...initialExtra, document_date: today() })
          setRows([{ ...EMPTY_LINE }])
        }
      } catch (err) {
        showToast(err.message || 'Failed to load', 'danger')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => { cancelled = true }
  }, [show, companyId, documentId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!form.customer) { setAddresses([]); return }
    erpGet(`customer-management/customers/${form.customer}/detail/`)
      .then((res) => setAddresses(res?.data?.addresses || []))
      .catch(() => setAddresses([]))
  }, [form.customer])

  const options = useMemo(() => ({
    terms: opts(lookups.payment_terms, 'id', (t) => `${t.name} — ${t.due_days} days`),
    priceLists: opts((lookups.price_lists || []).filter((p) => p.kind === priceKind), 'id', (p) => `${p.code} v${p.version} — ${p.name}`),
    projects: opts(lookups.projects, 'project_code', (p) => `${p.project_code} — ${p.project_name}`),
    salespeople: opts(lookups.salespeople, 'employee_id', 'employee_full_name'),
    addresses: addresses.filter((a) => a.address_type !== 'BILLING').map((a) => ({ value: String(a.id), label: a.label || a.address_line })),
  }), [lookups, addresses, priceKind])

  const onCustomer = (id, customer) => {
    setForm((f) => ({ ...f, customer: id, ship_to: '', payment_term: f.payment_term || customer?.payment_term || '' }))
    setRows((list) => list.map((r) => ({ ...r, tax_code: r.tax_code || customer?.default_tax_code || '' })))
  }

  const handleSubmit = async () => {
    if (!form.customer) return showToast('Choose the customer.', 'warning')
    const lines = rows.filter((r) => r.item)
    if (!lines.length) return showToast('Add at least one line.', 'warning')
    if (lines.some((r) => !(Number(r.quantity) > 0))) return showToast('Every line needs a quantity.', 'warning')
    const problem = validate?.(form)
    if (problem) return showToast(problem, 'warning')
    const payload = { company: companyId, ...form, lines: rowsToPayload(lines, lineExtras) }
    Object.keys(payload).forEach((k) => { if (payload[k] === '') payload[k] = k === 'notes' || k === 'terms' || k === 'customer_reference' ? '' : null })
    ;['header_discount_percent', 'header_discount_amount'].forEach((k) => { if (payload[k] === null) payload[k] = '0' })
    setSubmitting(true)
    try {
      const res = isEdit ? await api.update(documentId, payload) : await api.create(payload)
      showToast(res?.message || 'Saved', 'success')
      onSaved?.(res?.data)
    } catch (err) {
      showToast(err.message || 'Save failed', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const dropdown = (key, list, placeholder) => (
    <UniversalSearchableDropdown options={list} value={form[key] ? String(form[key]) : ''} onChange={(e) => set(key, e.target.value)}
      placeholder={placeholder} showIcon={false} />
  )

  return (
    <AppModal show={show} onHide={onHide} title={title} size="xl" onSubmit={handleSubmit} submitLabel={submitLabel}
      submitting={submitting} loading={loading} loadingMessage="Loading…">
      <Row className="g-3">
        <Section title="Customer & Terms" icon="solar:user-id-broken" />
        <Col md={4}>
          <CustomerPicker companyId={companyId} value={form.customer} onChange={onCustomer} required disabled={lockCustomer}
            params={priceKind === 'INTERCOMPANY' ? { customer_type: 'INTERCOMPANY' } : undefined} />
        </Col>
        <Field label="Date" required>
          <Form.Control size="sm" type="date" value={form.document_date || ''} onChange={(e) => set('document_date', e.target.value)} />
        </Field>
        <Field label="Customer Reference / PO">
          <Form.Control size="sm" value={form.customer_reference} onChange={(e) => set('customer_reference', e.target.value)} />
        </Field>
        <Field label="Payment Term">{dropdown('payment_term', options.terms, "Customer's term")}</Field>
        <Field label="Price List" hint="Blank picks the best list for the customer.">{dropdown('price_list', options.priceLists, 'Automatic')}</Field>
        <Field label="Salesperson">{dropdown('salesperson', options.salespeople, "Customer's salesperson")}</Field>
        <Field label="Ship To / Site">{dropdown('ship_to', options.addresses, form.customer ? 'No delivery address' : 'Choose customer first')}</Field>
        <Field label="Project">{dropdown('project', options.projects, 'None')}</Field>
        {renderExtra?.({ form, set, lookups })}

        <Section title="Lines" icon="solar:list-check-broken" />
        <Col xs={12}>
          <SalesLinesEditor companyId={companyId} customerId={form.customer} priceListId={form.price_list}
            documentDate={form.document_date} kind={priceKind} rows={rows} setRows={setRows} taxCodes={lookups.tax_codes || []}
            headerDiscountPercent={form.header_discount_percent} headerDiscountAmount={form.header_discount_amount}
            extraColumns={extraColumns?.(lookups, form)} />
        </Col>

        <Section title="Discount, Notes & Terms" icon="solar:document-text-broken" />
        <Field label="Order Discount %" md={3}>
          <Form.Control size="sm" type="number" min="0" max="100" step="0.01" value={form.header_discount_percent}
            onChange={(e) => setForm((f) => ({ ...f, header_discount_percent: e.target.value, header_discount_amount: '' }))} />
        </Field>
        <Field label="Or Order Discount Amount" md={3}>
          <Form.Control size="sm" type="number" min="0" step="0.01" value={form.header_discount_amount}
            onChange={(e) => setForm((f) => ({ ...f, header_discount_amount: e.target.value, header_discount_percent: '' }))} />
        </Field>
        <Field label="Notes" md={6}>
          <Form.Control size="sm" as="textarea" rows={2} value={form.notes} onChange={(e) => set('notes', e.target.value)} />
        </Field>
        <Field label="Terms & Conditions" md={12}>
          <Form.Control size="sm" as="textarea" rows={2} value={form.terms} onChange={(e) => set('terms', e.target.value)} />
        </Field>
      </Row>
    </AppModal>
  )
}

export default SalesDocumentModal
