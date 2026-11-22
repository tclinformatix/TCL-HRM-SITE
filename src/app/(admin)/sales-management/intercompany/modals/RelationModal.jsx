'use client'

import { useEffect, useMemo, useState } from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { missingRelationFields, relationForm, relationPayload } from '@/components/sales/intercompanyHelpers'
import { intercompanyApi } from '../utils/intercompanyApi'

const opts = (rows, label) => (rows || []).map((r) => ({ value: String(r.id ?? r.employee_id), label: label(r) }))
const account = (a) => `${a.code} - ${a.name}`

const Field = ({ label, required, help, children, md = 6 }) => (
  <Col md={md}>
    <Form.Label className="fs-12 fw-semibold mb-1">{label} {required && <span className="text-danger">*</span>}</Form.Label>
    {children}
    {help && <div className="fs-11 text-muted mt-1">{help}</div>}
  </Col>
)

/** Create or edit an inter-company relation. Pickers on each side load from that side's company. */
const RelationModal = ({ show, onHide, relation, defaultCompany, onSaved }) => {
  const [form, setForm] = useState(relationForm(null))
  const [lookups, setLookups] = useState({ companies: [] })
  const [submitting, setSubmitting] = useState(false)
  const editing = Boolean(relation)

  useEffect(() => {
    if (!show) return
    const start = relationForm(relation)
    if (!relation && defaultCompany) start.company = String(defaultCompany)
    setForm(start)
  }, [show, relation, defaultCompany])

  useEffect(() => {
    if (!show) return
    intercompanyApi.lookups(form.company || undefined, form.buyer_company || undefined)
      .then((res) => setLookups(res?.data || { companies: [] }))
      .catch((err) => showToast(err.message, 'danger'))
  }, [show, form.company, form.buyer_company])

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))
  const setCompany = (key, value) => setForm((f) => ({
    ...f, [key]: value,
    ...(key === 'company'
      ? { seller_customer: '', due_from_account: '', ic_revenue_account: '', price_list: '' }
      : { buyer_vendor: '', due_to_account: '', receiving_warehouse: '', buyer_agent: '', seller_customer: '' }),
  }))

  const seller = lookups.seller || {}
  const buyer = lookups.buyer || {}
  const companyOptions = useMemo(() => (lookups.companies || []).map((c) => ({ value: String(c.id), label: c.name })), [lookups.companies])
  const buyerOptions = companyOptions.filter((c) => c.value !== form.company)

  const save = async () => {
    const missing = missingRelationFields(form)
    if (missing.length) return showToast(`Fill in: ${missing.join(', ')}.`, 'warning')
    setSubmitting(true)
    try {
      const payload = relationPayload(form)
      const res = editing ? await intercompanyApi.update(relation.id, payload) : await intercompanyApi.create(payload)
      showToast(res?.message || 'Saved', 'success')
      onSaved?.(res?.data)
    } catch (err) {
      showToast(err.message, 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const dropdown = (key, options, placeholder, disabled) => (
    <UniversalSearchableDropdown options={options} value={form[key]} onChange={(e) => set(key, e.target.value)}
      placeholder={placeholder} showIcon={false} disabled={disabled} />
  )

  return (
    <AppModal show={show} onHide={onHide} size="xl" onSubmit={save} submitting={submitting}
      title={editing ? 'Edit Inter-company Relation' : 'Add Inter-company Relation'}
      submitLabel={editing ? 'Save Changes' : 'Create Relation'}>
      <Row className="g-3">
        <Field label="Selling Company" required>
          <UniversalSearchableDropdown options={companyOptions} value={form.company} disabled={editing}
            onChange={(e) => setCompany('company', e.target.value)} placeholder="Select company" showIcon={false} />
        </Field>
        <Field label="Buying Company" required help="A sister company. You need access to both companies.">
          <UniversalSearchableDropdown options={buyerOptions} value={form.buyer_company} disabled={editing || !form.company}
            onChange={(e) => setCompany('buyer_company', e.target.value)} placeholder="Select company" showIcon={false} />
        </Field>

        <Col xs={12}><div className="fs-13 fw-semibold border-bottom pb-1">Seller side</div></Col>
        <Field label="Customer for the Buyer" required help="An inter-company customer whose sister company is the buyer.">
          {dropdown('seller_customer', opts(seller.customers, (c) => `${c.customer_name}${c.customer_code ? ` (${c.customer_code})` : ''}`),
            form.buyer_company ? 'Select customer' : 'Choose both companies first', !form.buyer_company)}
        </Field>
        <Field label="Due-from Account" required help="Debited instead of trade receivable (asset).">
          {dropdown('due_from_account', opts(seller.asset_accounts, account), 'Select account', !form.company)}
        </Field>
        <Field label="Inter-company Revenue" help="Optional. Blank = each item's revenue account.">
          {dropdown('ic_revenue_account', opts(seller.revenue_accounts, account), 'Item revenue account', !form.company)}
        </Field>
        <Field label="Inter-company Price List" help="Optional default for inter-company orders.">
          {dropdown('price_list', opts(seller.price_lists, (p) => `${p.name}${p.code ? ` (${p.code})` : ''} · ${p.status}`), 'None', !form.company)}
        </Field>

        <Col xs={12}><div className="fs-13 fw-semibold border-bottom pb-1">Buyer side</div></Col>
        <Field label="Vendor for the Seller" required>
          {dropdown('buyer_vendor', opts(buyer.vendors, (v) => `${v.supplier_name}${v.vendor_code ? ` (${v.vendor_code})` : ''}`), 'Select vendor', !form.buyer_company)}
        </Field>
        <Field label="Due-to Account" required help="Credited instead of accounts payable (liability).">
          {dropdown('due_to_account', opts(buyer.liability_accounts, account), 'Select account', !form.buyer_company)}
        </Field>
        <Field label="Receiving Warehouse" required help="Mirrored goods receipts land here.">
          {dropdown('receiving_warehouse', opts(buyer.warehouses, (w) => `${w.name}${w.code ? ` (${w.code})` : ''}`), 'Select warehouse', !form.buyer_company)}
        </Field>
        <Field label="Buyer Document Owner" required help="Buyer employee who owns the mirrored PO, receipts and bills.">
          {dropdown('buyer_agent', opts(buyer.employees, (e) => `${e.employee_full_name} (${e.employee_id})`), 'Select employee', !form.buyer_company)}
        </Field>

        <Field label="Notes" md={9}>
          <Form.Control as="textarea" rows={2} size="sm" value={form.notes} onChange={(e) => set('notes', e.target.value)} />
        </Field>
        <Col md={3} className="d-flex align-items-end">
          <Form.Check type="switch" id="relation-active" label="Active" checked={form.is_active} onChange={(e) => set('is_active', e.target.checked)} />
        </Col>
      </Row>
    </AppModal>
  )
}

export default RelationModal
