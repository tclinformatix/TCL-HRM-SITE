'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Modal, Form, Row, Col, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { showToast } from '@/utils/toast'
import { CapsuleList } from '../components/Capsules'
import { COUNTRIES_LIST, itemPathLabel } from '../utils/helper'
import { vendorApi } from '../utils/vendorApi'

const EMPTY = {
  vendor_name: '',
  contact_no: '',
  email: '',
  representative: '',
  country: '',
  office_address: '',
  is_a_foreign_supplier: false,
  is_active: true,
  // A "local shop" is a lightweight vendor added from a purchase form. Clearing
  // the flag is the upgrade to a full supplier, and that is exactly when the bank
  // details and address become required.
  is_local_shop: false,
  bank_name: '',
  branch_name: '',
  account_name: '',
  account_no: '',
  bank_routing_no: '',
  tin_no: '',
  bin_no: '',
}

/** A required marker that disappears while the vendor is just a local shop. */
const Req = ({ when = true }) => (when ? <span className="text-danger"> *</span> : null)

const Section = ({ title }) => (
  <Col md={12}>
    <h6 className="text-primary border-bottom pb-1 mb-2">{title}</h6>
  </Col>
)

/**
 * Create / edit a vendor, including its vendor types (with each type's dynamic
 * attributes expanded inline) and the items/categories/services it can deliver
 * (shown as capsules). Everything saves in ONE atomic request — the backend
 * accepts `type_assignments` + `capabilities` nested on create/update.
 */
const VendorModal = ({ show, onHide, companyId, vendor, onSaved }) => {
  const isEdit = Boolean(vendor)

  const [form, setForm] = useState(EMPTY)
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // types
  const [typeOptions, setTypeOptions] = useState([])
  const [selectedTypeIds, setSelectedTypeIds] = useState([])
  const [schemas, setSchemas] = useState({})        // typeId -> [attributes]
  const [typeValues, setTypeValues] = useState({})  // typeId -> { key: value }

  // capabilities
  const [itemOptions, setItemOptions] = useState([])
  const [serviceOptions, setServiceOptions] = useState([])
  const [categoryOptions, setCategoryOptions] = useState([])
  const [subCategoryOptions, setSubCategoryOptions] = useState([])
  const [selectedItems, setSelectedItems] = useState([])
  const [selectedServices, setSelectedServices] = useState([])
  const [selectedCategories, setSelectedCategories] = useState([])
  const [selectedSubCategories, setSelectedSubCategories] = useState([])
  const [customTags, setCustomTags] = useState([])
  const [customDraft, setCustomDraft] = useState('')

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  // While this is a local shop, the full profile is not demanded of it.
  const isLocalShop = !!form.is_local_shop

  const loadSchema = useCallback(async (typeId) => {
    if (schemas[typeId]) return
    try {
      const detail = await vendorApi.types.detail(typeId, companyId)
      setSchemas((s) => ({ ...s, [typeId]: detail?.attributes || [] }))
    } catch (err) {
      showToast(err.message || 'Failed to load type attributes', 'danger')
    }
  }, [companyId, schemas])

  // ── open: (edit) load the FULL record first, then the lookups ───────────────
  // The list row omits office_address / bank fields, so seeding from it would
  // send blanks and 400 — always re-fetch the detail in edit mode.
  // The already-tagged ids are passed as `includeIds` so their capsules stay
  // labelled even when they fall outside the first page of the item search.
  useEffect(() => {
    if (!show || !companyId) return
    let cancelled = false

    ;(async () => {
      setLoading(true)
      try {
        const detail = isEdit ? await vendorApi.vendors.detail(vendor.id, companyId) : null
        if (cancelled) return

        const caps = detail?.capabilities || []
        const taggedItems = caps.filter((c) => c.capability_type === 'ITEM').map((c) => String(c.item))
        const taggedServices = caps.filter((c) => c.capability_type === 'SERVICE').map((c) => String(c.item))

        // Items and Services are disjoint views of the same catalogue: a
        // "service" is just an Item with is_service=true. Pass the flag both
        // ways so a service never shows up in the Items picker.
        const [types, items, services, cats] = await Promise.all([
          vendorApi.types.dropdown(companyId),
          vendorApi.lookups.items(companyId, { isService: false, includeIds: taggedItems }),
          vendorApi.lookups.items(companyId, { isService: true, includeIds: taggedServices }),
          vendorApi.lookups.categories(companyId),
        ])
        if (cancelled) return

        setTypeOptions(Array.isArray(types) ? types : [])
        setItemOptions(Array.isArray(items) ? items : [])
        setServiceOptions(Array.isArray(services) ? services : [])
        setCategoryOptions(cats?.categories || [])
        setSubCategoryOptions(cats?.sub_categories || [])

        if (detail) {
          setForm({ ...EMPTY, ...detail, vendor_name: detail.vendor_name || detail.supplier_name || '' })

          const assignments = detail.type_assignments || []
          setSelectedTypeIds(assignments.map((a) => String(a.vendor_type)))
          setSchemas(Object.fromEntries(assignments.map((a) => [String(a.vendor_type), a.attributes || []])))
          setTypeValues(Object.fromEntries(assignments.map((a) => [String(a.vendor_type), a.values || {}])))

          setSelectedItems(taggedItems)
          setSelectedServices(taggedServices)
          setSelectedCategories(caps.filter((c) => c.capability_type === 'ITEM_CATEGORY').map((c) => String(c.item_category)))
          setSelectedSubCategories(caps.filter((c) => c.capability_type === 'ITEM_SUBCATEGORY').map((c) => String(c.item_sub_category)))
          setCustomTags(caps.filter((c) => c.capability_type === 'CUSTOM').map((c) => c.custom_label))
        } else {
          setForm(EMPTY)
          setSelectedTypeIds([]); setSchemas({}); setTypeValues({})
          setSelectedItems([]); setSelectedServices([])
          setSelectedCategories([]); setSelectedSubCategories([])
          setCustomTags([]); setCustomDraft('')
        }
      } catch (err) {
        showToast(err.message || 'Failed to load vendor', 'danger')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()

    return () => { cancelled = true }
  }, [show, companyId, isEdit, vendor?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // fetch the schema of any newly selected type so its attributes expand inline
  useEffect(() => {
    selectedTypeIds.forEach((id) => { loadSchema(id) })
  }, [selectedTypeIds]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── server-searched item lookup ─────────────────────────────────────────────
  // `includeIds` keeps the currently-selected items in the option set, so their
  // capsules never lose their label while the user searches for something else.
  const searchItems = useCallback(async (term, isService) => {
    try {
      const rows = await vendorApi.lookups.items(companyId, {
        search: term,
        // pass the flag explicitly (not `|| undefined`) so `false` still
        // filters services OUT of the Items picker
        isService,
        includeIds: isService ? selectedServices : selectedItems,
      })
      if (isService) setServiceOptions(rows || [])
      else setItemOptions(rows || [])
    } catch {
      /* search failures are non-fatal — keep the last option set */
    }
  }, [companyId, selectedItems, selectedServices])

  const toOptions = (rows, labelFn) =>
    rows.map((r) => ({ value: String(r.id), label: labelFn(r) }))

  // Items/services read as "Category > Sub-category > Item name".
  const itemOpts = useMemo(() => toOptions(itemOptions, itemPathLabel), [itemOptions])
  const serviceOpts = useMemo(() => toOptions(serviceOptions, itemPathLabel), [serviceOptions])
  const categoryOpts = useMemo(() => toOptions(categoryOptions, (c) => c.name), [categoryOptions])
  const subCategoryOpts = useMemo(() => toOptions(subCategoryOptions, (c) => c.name), [subCategoryOptions])
  const typeOpts = useMemo(
    () => typeOptions.map((t) => ({ value: String(t.id), label: `${t.name} (${t.code})` })),
    [typeOptions],
  )

  const setAttrValue = (typeId, key, value) =>
    setTypeValues((v) => ({ ...v, [typeId]: { ...(v[typeId] || {}), [key]: value } }))

  const renderAttr = (typeId, attr) => {
    const value = typeValues[typeId]?.[attr.key] ?? ''
    if (attr.data_type === 'BOOLEAN') {
      return (
        <Form.Check
          checked={!!typeValues[typeId]?.[attr.key]}
          onChange={(e) => setAttrValue(typeId, attr.key, e.target.checked)}
        />
      )
    }
    if (attr.data_type === 'SELECT' || attr.data_type === 'MULTISELECT') {
      const opts = (attr.options || []).map((o) => ({ value: o, label: String(o) }))
      return (
        <UniversalSearchableDropdown
          options={opts}
          value={value}
          isMulti={attr.data_type === 'MULTISELECT'}
          onChange={(e) => setAttrValue(typeId, attr.key, e.target.value)}
          placeholder="Select an option..."
          showIcon={false}
        />
      )
    }
    const type = attr.data_type === 'NUMBER' ? 'number' : attr.data_type === 'DATE' ? 'date' : 'text'
    return (
      <Form.Control
        type={type}
        value={value}
        onChange={(e) => setAttrValue(typeId, attr.key, e.target.value)}
        placeholder={type === 'date' ? undefined : 'E.G. Sample value'}
      />
    )
  }

  const addCustomTag = () => {
    const v = customDraft.trim()
    if (!v) return
    if (customTags.includes(v)) { setCustomDraft(''); return }
    setCustomTags((t) => [...t, v])
    setCustomDraft('')
  }

  const buildPayload = () => {
    const type_assignments = selectedTypeIds.map((id) => ({
      vendor_type: id,
      values: typeValues[id] || {},
    }))
    const capabilities = [
      ...selectedItems.map((id) => ({ capability_type: 'ITEM', item: id })),
      ...selectedServices.map((id) => ({ capability_type: 'SERVICE', item: id })),
      ...selectedCategories.map((id) => ({ capability_type: 'ITEM_CATEGORY', item_category: id })),
      ...selectedSubCategories.map((id) => ({ capability_type: 'ITEM_SUBCATEGORY', item_sub_category: id })),
      ...customTags.map((v) => ({ capability_type: 'CUSTOM', custom_label: v })),
    ]
    const vendorFields = { ...form }
    delete vendorFields.vendor_code
    return { ...vendorFields, type_assignments, capabilities }
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    if (!form.vendor_name?.trim()) return showToast('Vendor name is required', 'warning')
    if (!isLocalShop) {
      if (!form.office_address?.trim()) return showToast('Office address is required', 'warning')
      const missing = [
        ['bank_name', 'Bank name'],
        ['branch_name', 'Branch'],
        ['account_name', 'Account name'],
        ['account_no', 'Account number'],
        ['bank_routing_no', 'Routing number'],
      ].find(([field]) => !String(form[field] || '').trim())
      if (missing) {
        return showToast(
          `${missing[1]} is required for a full supplier. Keep "Local shop" ticked to leave it blank.`,
          'warning',
        )
      }
    }

    // required dynamic attributes
    for (const typeId of selectedTypeIds) {
      for (const attr of schemas[typeId] || []) {
        const v = typeValues[typeId]?.[attr.key]
        if (attr.is_required && (v === undefined || v === '' || v === null)) {
          const t = typeOptions.find((x) => String(x.id) === String(typeId))
          return showToast(`"${attr.label}" is required for ${t?.name || 'the selected type'}`, 'warning')
        }
      }
    }

    setSubmitting(true)
    try {
      const payload = buildPayload()
      if (isEdit) {
        await vendorApi.vendors.update(vendor.id, companyId, payload)
        showToast('Vendor updated', 'success')
      } else {
        await vendorApi.vendors.create(companyId, payload)
        showToast('Vendor created', 'success')
      }
      onSaved?.()
    } catch (err) {
      showToast(err.message || 'Save failed', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} size="xl" centered scrollable>
      <Form onSubmit={onSubmit}>
        <Modal.Header closeButton>
          <Modal.Title>{isEdit ? 'Edit Vendor' : 'Add Vendor'}</Modal.Title>
        </Modal.Header>

        <Modal.Body style={{ maxHeight: 'calc(100vh - 220px)' }}>
          {loading ? (
            <div className="text-center py-5">
              <Spinner animation="border" size="sm" className="me-2" />
              Loading…
            </div>
          ) : (
            <Row className="g-3">
              <Section title="Basic" />
              <Col md={6}>
                <Form.Label>Vendor Name <span className="text-danger">*</span></Form.Label>
                <Form.Control value={form.vendor_name} onChange={(e) => set('vendor_name', e.target.value)} placeholder="E.G. ABC Trading Ltd." required />
              </Col>
              <Col md={6}>
                <UniversalSearchableDropdown
                  label="Country"
                  options={COUNTRIES_LIST}
                  value={form.country || ''}
                  valueKey="name"
                  labelKey="name"
                  onChange={(e) => set('country', e.target.value)}
                  placeholder="Select country..."
                  showIcon={false}
                />
              </Col>
              <Col md={4}>
                <Form.Label>Contact No</Form.Label>
                <Form.Control value={form.contact_no || ''} onChange={(e) => set('contact_no', e.target.value)} placeholder="E.G. +880 1712-345678" />
              </Col>
              <Col md={4}>
                <Form.Label>Email</Form.Label>
                <Form.Control type="email" value={form.email || ''} onChange={(e) => set('email', e.target.value)} placeholder="E.G. vendor@example.com" />
              </Col>
              <Col md={4}>
                <Form.Label>Representative</Form.Label>
                <Form.Control value={form.representative || ''} onChange={(e) => set('representative', e.target.value)} placeholder="E.G. Rahim Ahmed" />
              </Col>
              <Col md={12}>
                <Form.Label>Office Address<Req when={!isLocalShop} /></Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  value={form.office_address}
                  onChange={(e) => set('office_address', e.target.value)}
                  placeholder="E.G. 12 Motijheel C/A, Dhaka"
                  required={!isLocalShop}
                />
              </Col>
              <Col md={12} className="d-flex gap-4 flex-wrap">
                <Form.Check type="checkbox" label="Foreign vendor" checked={!!form.is_a_foreign_supplier} onChange={(e) => set('is_a_foreign_supplier', e.target.checked)} />
                <Form.Check type="checkbox" label="Active" checked={!!form.is_active} onChange={(e) => set('is_active', e.target.checked)} />
                <Form.Check
                  type="checkbox"
                  id="vendor-is-local-shop"
                  label="Local shop (no bank details needed)"
                  checked={isLocalShop}
                  onChange={(e) => set('is_local_shop', e.target.checked)}
                />
              </Col>
              {isLocalShop && (
                <Col md={12}>
                  <div className="border rounded bg-light-subtle p-2 fs-12 text-muted">
                    A local shop is a seller an employee buys from for cash. Only the name is
                    required. Untick <b>Local shop</b> to upgrade it to a full supplier — the
                    address and bank details are then required, which is what makes it payable
                    on credit.
                  </div>
                </Col>
              )}

              {/* ── Types: pick many; each selection expands its own attributes ── */}
              <Section title="Vendor Types" />
              <Col md={12}>
                <UniversalSearchableDropdown
                  options={typeOpts}
                  value={selectedTypeIds}
                  isMulti
                  onChange={(e) => setSelectedTypeIds(e.target.value || [])}
                  placeholder="Select vendor types..."
                  showIcon={false}
                />
              </Col>
              {selectedTypeIds.map((typeId) => {
                const type = typeOptions.find((t) => String(t.id) === String(typeId))
                const attrs = schemas[typeId] || []
                if (!attrs.length) return null
                return (
                  <Col md={12} key={typeId}>
                    <div className="border rounded p-2 bg-light-subtle">
                      <div className="fs-12 text-muted fw-semibold mb-2">{type?.name || 'Type'} attributes</div>
                      <Row className="g-2">
                        {attrs.map((attr) => (
                          <Col md={4} key={attr.id}>
                            <Form.Label className="fs-12">
                              {attr.label}{attr.is_required && <span className="text-danger"> *</span>}
                            </Form.Label>
                            {renderAttr(typeId, attr)}
                          </Col>
                        ))}
                      </Row>
                    </div>
                  </Col>
                )
              })}

              {/* ── Delivers: broadest first (whole categories), then specific
                     items/services. Item labels read as the catalogue path. ── */}
              <Section title="Delivers" />
              <Col md={6}>
                <UniversalSearchableDropdown
                  label="Item Categories"
                  options={categoryOpts}
                  value={selectedCategories}
                  isMulti
                  onChange={(e) => setSelectedCategories(e.target.value || [])}
                  placeholder="Select item categories..."
                  icon="solar:folder-broken"
                />
              </Col>
              <Col md={6}>
                <UniversalSearchableDropdown
                  label="Item Sub-categories"
                  options={subCategoryOpts}
                  value={selectedSubCategories}
                  isMulti
                  onChange={(e) => setSelectedSubCategories(e.target.value || [])}
                  placeholder="Select item sub-categories..."
                  icon="solar:folder-broken"
                />
              </Col>
              <Col md={6}>
                <UniversalSearchableDropdown
                  label="Items"
                  options={itemOpts}
                  value={selectedItems}
                  isMulti
                  serverSearch
                  onSearchChange={(term) => searchItems(term, false)}
                  onChange={(e) => setSelectedItems(e.target.value || [])}
                  placeholder="Select items..."
                  icon="solar:box-broken"
                />
              </Col>
              <Col md={6}>
                <UniversalSearchableDropdown
                  label="Services"
                  options={serviceOpts}
                  value={selectedServices}
                  isMulti
                  serverSearch
                  onSearchChange={(term) => searchItems(term, true)}
                  onChange={(e) => setSelectedServices(e.target.value || [])}
                  placeholder="Select services..."
                  icon="solar:settings-broken"
                />
              </Col>
              <Col md={12}>
                <Form.Label className="fs-12">Other capabilities</Form.Label>
                <div className="d-flex gap-2">
                  <Form.Control
                    value={customDraft}
                    onChange={(e) => setCustomDraft(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustomTag() } }}
                    placeholder="E.G. Site clearing — press Enter to add"
                  />
                  <AppButton type="button" variant="soft-primary" icon="solar:add-circle-broken" onClick={addCustomTag}>
                    Add
                  </AppButton>
                </div>
                {customTags.length > 0 && (
                  <div className="mt-2">
                    <CapsuleList
                      items={customTags.map((t) => ({ key: t, label: t }))}
                      variant="secondary"
                      icon="solar:tag-broken"
                      onRemove={(c) => setCustomTags((tags) => tags.filter((t) => t !== c.key))}
                    />
                  </div>
                )}
              </Col>
              <Col md={12}>
                <div className="border-top pt-2 fs-12 text-muted d-flex align-items-center gap-1">
                  <IconifyIcon icon="solar:info-circle-broken" className="fs-14" />
                  Price, lead time and preferred-supplier settings are managed per item on the vendor&apos;s Capabilities tab.
                </div>
              </Col>

              <Section title="Bank" />
              <Col md={4}><Form.Label>Bank Name<Req when={!isLocalShop} /></Form.Label><Form.Control value={form.bank_name || ''} onChange={(e) => set('bank_name', e.target.value)} placeholder="E.G. BRAC Bank PLC" /></Col>
              <Col md={4}><Form.Label>Branch<Req when={!isLocalShop} /></Form.Label><Form.Control value={form.branch_name || ''} onChange={(e) => set('branch_name', e.target.value)} placeholder="E.G. Gulshan Branch" /></Col>
              <Col md={4}><Form.Label>Account Name<Req when={!isLocalShop} /></Form.Label><Form.Control value={form.account_name || ''} onChange={(e) => set('account_name', e.target.value)} placeholder="E.G. ABC Trading Ltd." /></Col>
              <Col md={6}><Form.Label>Account No<Req when={!isLocalShop} /></Form.Label><Form.Control value={form.account_no || ''} onChange={(e) => set('account_no', e.target.value)} placeholder="E.G. 1234567890" /></Col>
              <Col md={6}><Form.Label>Routing No<Req when={!isLocalShop} /></Form.Label><Form.Control value={form.bank_routing_no || ''} onChange={(e) => set('bank_routing_no', e.target.value)} placeholder="E.G. 060261726" /></Col>

              <Section title="Business" />
              <Col md={6}><Form.Label>TIN No</Form.Label><Form.Control value={form.tin_no || ''} onChange={(e) => set('tin_no', e.target.value)} placeholder="E.G. 123456789012" /></Col>
              <Col md={6}><Form.Label>BIN No</Form.Label><Form.Control value={form.bin_no || ''} onChange={(e) => set('bin_no', e.target.value)} placeholder="E.G. 000123456-0101" /></Col>
            </Row>
          )}
        </Modal.Body>

        <Modal.Footer>
          <AppButton variant="light" onClick={onHide} disabled={submitting}>Cancel</AppButton>
          <AppButton variant="primary" type="submit" loading={submitting} disabled={loading}>
            {isEdit ? 'Update Vendor' : 'Add Vendor'}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default VendorModal
