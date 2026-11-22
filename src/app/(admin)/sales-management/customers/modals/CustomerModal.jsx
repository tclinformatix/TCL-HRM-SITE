'use client'

import { useEffect, useMemo, useState } from 'react'
import { Col, Form, Row, Table } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { showToast } from '@/utils/toast'
import { ADDRESS_TYPES, CUSTOMER_TYPES } from '../utils/helper'
import { customerApi } from '../utils/customerApi'

const EMPTY = {
  customer_name: '',
trade_name: '',
customer_type: 'COMPANY',
customer_group: '',
contact_no: '',
email: '',
  website: '',
tin_no: '',
bin_no: '',
trade_license_no: '',
currency: '',
salesperson: '',
payment_term: '',
  default_tax_code: '',
vds_applicable: false,
ait_applicable: false,
credit_limit: '0',
ar_account: '',
  intercompany_company: '',
notes: '',
is_active: true,
}
const EMPTY_CONTACT = { name: '', designation: '', phone: '', email: '', is_primary: false }
const EMPTY_ADDRESS = { address_type: 'BILLING', label: '', address_line: '', city: '', district: '', country: 'Bangladesh', project: '', contact_person: '', contact_phone: '', is_default: false }

const Section = ({ title, icon }) => (
  <Col xs={12}>
    <div className="d-flex align-items-center gap-2 border-bottom pb-1 mb-1 mt-2">
      <IconifyIcon icon={icon} className="text-primary fs-18" />
      <h6 className="text-primary mb-0 fw-bold">{title}</h6>
    </div>
  </Col>
)

const Field = ({ label, required, md = 4, children }) => (
  <Col md={md}>
    <Form.Group>
      <Form.Label className="text-dark fs-12 mb-1 fw-semibold">
        {label} {required && <span className="text-danger">*</span>}
      </Form.Label>
      {children}
    </Form.Group>
  </Col>
)

const opts = (rows, value, label) => (rows || []).map((r) => ({ value: String(r[value]), label: typeof label === 'function' ? label(r) : r[label] }))

/**
 * Create / edit a customer with its contacts and addresses in one request — the backend
 * replaces both lists on save, so the modal always sends the whole set.
 */
const CustomerModal = ({ show, onHide, companyId, customer, onSaved }) => {
  const isEdit = Boolean(customer)
  const [form, setForm] = useState(EMPTY)
  const [contacts, setContacts] = useState([])
  const [addresses, setAddresses] = useState([])
  const [lookups, setLookups] = useState({})
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))

  useEffect(() => {
    if (!show || !companyId) return
    let cancelled = false
    ;(async () => {
      setLoading(true)
      try {
        const [lookupRes, detailRes] = await Promise.all([
          customerApi.customers.lookups(companyId),
          isEdit ? customerApi.customers.detail(customer.id) : Promise.resolve(null),
        ])
        if (cancelled) return
        setLookups(lookupRes?.data || {})
        const detail = detailRes?.data
        if (detail) {
          const pick = Object.fromEntries(Object.keys(EMPTY).map((k) => [k, detail[k] ?? EMPTY[k]]))
          setForm({ ...pick, credit_limit: String(detail.credit_limit ?? '0') })
          setContacts((detail.contacts || []).map(({ id, ...rest }) => rest))
          setAddresses((detail.addresses || []).map(({ id, project_name, ...rest }) => ({ ...rest, project: rest.project || '' })))
        } else {
          setForm(EMPTY)
          setContacts([])
          setAddresses([{ ...EMPTY_ADDRESS, is_default: true }])
        }
      } catch (err) {
        showToast(err.message || 'Failed to load customer', 'danger')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => { cancelled = true }
  }, [show, companyId, isEdit, customer?.id])

  const options = useMemo(() => ({
    groups: opts(lookups.customer_groups, 'id', (g) => `${g.name} (${g.code})`),
    terms: opts(lookups.payment_terms, 'id', (t) => `${t.name} — ${t.due_days} days`),
    taxes: opts(lookups.tax_codes, 'id', (t) => `${t.code} (${Number(t.rate)}%)`),
    currencies: opts(lookups.currencies, 'id', 'code'),
    accounts: opts(lookups.accounts, 'id', (a) => `${a.code} - ${a.name}`),
    projects: opts(lookups.projects, 'project_code', (p) => `${p.project_code} — ${p.project_name}`),
    salespeople: opts(lookups.salespeople, 'employee_id', 'employee_full_name'),
    sisters: opts(lookups.sister_companies, 'id', 'company_name'),
  }), [lookups])

  const updateRow = (setter) => (index, key, value) =>
    setter((rows) => rows.map((row, i) => (i === index ? { ...row, [key]: value } : row)))
  const setContact = updateRow(setContacts)
  const setAddress = updateRow(setAddresses)

  const handleSubmit = async () => {
    if (!form.customer_name.trim()) return showToast('Customer name is required.', 'warning')
    if (form.customer_type === 'INTERCOMPANY' && !form.intercompany_company) {
      return showToast('Pick the sister company this customer represents.', 'warning')
    }
    if (contacts.some((c) => !c.name.trim())) return showToast('Every contact needs a name.', 'warning')
    if (addresses.some((a) => !a.address_line.trim())) return showToast('Every address needs an address line.', 'warning')

    const payload = { company: companyId, ...form, contacts, addresses }
    ;['customer_group', 'currency', 'salesperson', 'payment_term', 'default_tax_code', 'ar_account', 'intercompany_company']
      .forEach((key) => { if (!payload[key]) payload[key] = null })
    if (payload.customer_type !== 'INTERCOMPANY') payload.intercompany_company = null
    payload.addresses = addresses.map((a) => ({ ...a, project: a.project || null }))

    setSubmitting(true)
    try {
      if (isEdit) await customerApi.customers.update(customer.id, payload)
      else await customerApi.customers.create(payload)
      showToast(isEdit ? 'Customer updated' : 'Customer created', 'success')
      onSaved?.()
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
    <AppModal
      show={show}
      onHide={onHide}
      title={isEdit ? `Edit Customer — ${customer?.customer_name || ''}` : 'Add Customer'}
      size="xl"
      onSubmit={handleSubmit}
      submitLabel={isEdit ? 'Save Changes' : 'Create Customer'}
      submitting={submitting}
      loading={loading}
      loadingMessage="Loading customer…"
    >
      <Row className="g-3">
        <Section title="Profile" icon="solar:user-id-broken" />
        <Field label="Customer Name" required md={6}>
          <Form.Control size="sm" value={form.customer_name} onChange={(e) => set('customer_name', e.target.value)} />
        </Field>
        <Field label="Trade Name" md={6}>
          <Form.Control size="sm" value={form.trade_name} onChange={(e) => set('trade_name', e.target.value)} />
        </Field>
        <Field label="Type" required>
          <UniversalSearchableDropdown options={CUSTOMER_TYPES} value={form.customer_type} onChange={(e) => set('customer_type', e.target.value)} showIcon={false} />
        </Field>
        {form.customer_type === 'INTERCOMPANY' && (
          <Field label="Sister Company" required>{dropdown('intercompany_company', options.sisters, 'Select sister company')}</Field>
        )}
        <Field label="Customer Group">{dropdown('customer_group', options.groups, 'No group')}</Field>
        <Field label="Phone">
          <Form.Control size="sm" value={form.contact_no} onChange={(e) => set('contact_no', e.target.value)} />
        </Field>
        <Field label="Email">
          <Form.Control size="sm" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} />
        </Field>
        <Field label="Website">
          <Form.Control size="sm" value={form.website} onChange={(e) => set('website', e.target.value)} />
        </Field>

        <Section title="Commercial & Credit" icon="solar:card-2-broken" />
        <Field label="Payment Term">{dropdown('payment_term', options.terms, 'From group / due on invoice')}</Field>
        <Field label="Billing Currency">{dropdown('currency', options.currencies, 'Company base currency')}</Field>
        <Field label="Salesperson">{dropdown('salesperson', options.salespeople, 'Unassigned')}</Field>
        <Field label="Credit Limit">
          <Form.Control size="sm" type="number" min="0" step="0.01" value={form.credit_limit} onChange={(e) => set('credit_limit', e.target.value)} />
          <Form.Text className="text-muted fs-11">0 means cash / advance only.</Form.Text>
        </Field>
        <Field label="Receivable Account Override">{dropdown('ar_account', options.accounts, 'Group / configured AR')}</Field>
        <Field label="Status">
          <Form.Check type="switch" id="customer-active" label={form.is_active ? 'Active' : 'Inactive'} checked={form.is_active}
            onChange={(e) => set('is_active', e.target.checked)} />
        </Field>

        <Section title="Tax" icon="solar:bill-check-broken" />
        <Field label="BIN (VAT Reg.)">
          <Form.Control size="sm" className="font-monospace" value={form.bin_no} onChange={(e) => set('bin_no', e.target.value)} />
        </Field>
        <Field label="TIN">
          <Form.Control size="sm" className="font-monospace" value={form.tin_no} onChange={(e) => set('tin_no', e.target.value)} />
        </Field>
        <Field label="Trade License">
          <Form.Control size="sm" value={form.trade_license_no} onChange={(e) => set('trade_license_no', e.target.value)} />
        </Field>
        <Field label="Default Output VAT">{dropdown('default_tax_code', options.taxes, 'No default')}</Field>
        <Field label="Withholding by Customer" md={8}>
          <div className="d-flex gap-4 pt-1">
            <Form.Check type="checkbox" id="vds" label="Deducts VAT at source (VDS)" checked={form.vds_applicable} onChange={(e) => set('vds_applicable', e.target.checked)} />
            <Form.Check type="checkbox" id="ait" label="Deducts AIT" checked={form.ait_applicable} onChange={(e) => set('ait_applicable', e.target.checked)} />
          </div>
        </Field>

        <Section title="Contacts" icon="solar:phone-calling-broken" />
        <Col xs={12}>
          <ChildTable
            rows={contacts}
            emptyText="No contacts yet"
            addLabel="Add Contact"
            onAdd={() => setContacts((rows) => [...rows, { ...EMPTY_CONTACT, is_primary: rows.length === 0 }])}
            onRemove={(i) => setContacts((rows) => rows.filter((_, idx) => idx !== i))}
            headers={['Name', 'Designation', 'Phone', 'Email', 'Primary']}
            renderRow={(row, i) => (
              <>
                <td><Form.Control size="sm" value={row.name} onChange={(e) => setContact(i, 'name', e.target.value)} /></td>
                <td><Form.Control size="sm" value={row.designation} onChange={(e) => setContact(i, 'designation', e.target.value)} /></td>
                <td><Form.Control size="sm" value={row.phone} onChange={(e) => setContact(i, 'phone', e.target.value)} /></td>
                <td><Form.Control size="sm" value={row.email} onChange={(e) => setContact(i, 'email', e.target.value)} /></td>
                <td className="text-center">
                  <Form.Check type="radio" name="primary-contact" checked={!!row.is_primary}
                    onChange={() => setContacts((rows) => rows.map((r, idx) => ({ ...r, is_primary: idx === i })))} />
                </td>
              </>
            )}
          />
        </Col>

        <Section title="Addresses & Delivery Sites" icon="solar:map-point-broken" />
        <Col xs={12}>
          <ChildTable
            rows={addresses}
            emptyText="No addresses yet"
            addLabel="Add Address"
            onAdd={() => setAddresses((rows) => [...rows, { ...EMPTY_ADDRESS }])}
            onRemove={(i) => setAddresses((rows) => rows.filter((_, idx) => idx !== i))}
            headers={['Type', 'Label', 'Address', 'City', 'Project (site)', 'Contact', 'Default']}
            renderRow={(row, i) => (
              <>
                <td style={{ minWidth: 130 }}>
                  <UniversalSearchableDropdown options={ADDRESS_TYPES} value={row.address_type} onChange={(e) => setAddress(i, 'address_type', e.target.value)} showIcon={false} />
                </td>
                <td><Form.Control size="sm" value={row.label} onChange={(e) => setAddress(i, 'label', e.target.value)} /></td>
                <td style={{ minWidth: 200 }}><Form.Control size="sm" value={row.address_line} onChange={(e) => setAddress(i, 'address_line', e.target.value)} /></td>
                <td><Form.Control size="sm" value={row.city} onChange={(e) => setAddress(i, 'city', e.target.value)} /></td>
                <td style={{ minWidth: 180 }}>
                  <UniversalSearchableDropdown options={options.projects} value={row.project ? String(row.project) : ''} onChange={(e) => setAddress(i, 'project', e.target.value)}
                    placeholder="—" showIcon={false} disabled={row.address_type !== 'SITE'} />
                </td>
                <td><Form.Control size="sm" placeholder="Name / phone" value={row.contact_person} onChange={(e) => setAddress(i, 'contact_person', e.target.value)} /></td>
                <td className="text-center">
                  <Form.Check type="checkbox" checked={!!row.is_default}
                    onChange={(e) => setAddresses((rows) => rows.map((r, idx) => (
                      idx === i ? { ...r, is_default: e.target.checked }
                        : (e.target.checked && r.address_type === row.address_type ? { ...r, is_default: false } : r))))} />
                </td>
              </>
            )}
          />
        </Col>

        <Field label="Notes" md={12}>
          <Form.Control as="textarea" rows={2} size="sm" value={form.notes} onChange={(e) => set('notes', e.target.value)} />
        </Field>
      </Row>
    </AppModal>
  )
}

/** Inline editable child rows (contacts, addresses) — the PO line editor's table style. */
const ChildTable = ({ rows, headers, renderRow, onAdd, onRemove, addLabel, emptyText }) => (
  <>
    {rows.length === 0 ? (
      <div className="border border-dashed rounded p-3 text-center text-muted fs-13">
        {emptyText}
        <div className="mt-2"><AppButton size="sm" variant="soft-primary" icon="solar:add-circle-broken" onClick={onAdd}>{addLabel}</AppButton></div>
      </div>
    ) : (
      <>
        <div className="table-responsive">
          <Table bordered hover className="align-middle fs-13 mb-2">
            <thead className="table-light">
              <tr>{headers.map((h) => <th key={h} className="fs-12">{h}</th>)}<th style={{ width: 50 }} /></tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={i}>
                  {renderRow(row, i)}
                  <td className="text-center">
                    <AppButton size="sm" variant="soft-danger" icon="solar:trash-bin-trash-broken" title="Remove" onClick={() => onRemove(i)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
        <AppButton size="sm" variant="soft-primary" icon="solar:add-circle-broken" onClick={onAdd}>{addLabel}</AppButton>
      </>
    )}
  </>
)

export default CustomerModal
