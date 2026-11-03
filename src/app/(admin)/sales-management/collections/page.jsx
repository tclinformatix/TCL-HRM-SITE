'use client'

import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Alert, Card, CardBody, Col, Form, Row, Table } from 'react-bootstrap'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import StatusBadge from '@/components/ui/StatusBadge'
import AppButton from '@/components/ui/AppButton'
import AppModal from '@/components/ui/AppModal'
import CardTabs from '@/components/ui/CardTabs'
import KpiTile from '@/components/ui/KpiTile'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import CustomerPicker from '@/components/form/CustomerPicker'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { ReasonModal } from '@/components/sales/DocumentParts'
import { certificateApi, collectionsApi } from '@/components/sales/salesApi'
import { CERTIFICATE_STATUSES, CERTIFICATE_TYPES, allocatable, labelOf, money, sumOf } from '@/components/sales/salesHelpers'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'
import useUrlFilter from '@/hooks/useUrlFilter'
import { fetchCompanies } from '@/utils/erpHttp'
import { showToast } from '@/utils/toast'

/** Set part of a posted receipt against one open item. */
const AllocateModal = ({ show, onHide, customer, items, credits, initialItem, onDone }) => {
  const [item, setItem] = useState('')
  const [receipt, setReceipt] = useState('')
  const [amount, setAmount] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!show) return
    setItem(initialItem || items[0]?.id || '')
    setReceipt(credits[0]?.id || '')
  }, [show]) // eslint-disable-line react-hooks/exhaustive-deps
  const target = items.find((i) => i.id === item)
  const credit = credits.find((c) => c.id === receipt)
  const cap = allocatable(target?.open, credit?.free)
  useEffect(() => { setAmount(cap ? String(cap) : '') }, [item, receipt]) // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async () => {
    if (!target || !credit || !(Number(amount) > 0)) return
    setBusy(true)
    try {
      const res = await collectionsApi.allocate({ customer, kind: target.kind, target: target.id, receipt: credit.id, amount })
      showToast(res?.message || 'Allocated', 'success')
      onDone(res.data)
    } catch (err) {
      showToast(err.message || 'Could not allocate', 'danger')
    } finally {
      setBusy(false)
    }
  }
  return (
    <AppModal show={show} onHide={onHide} title="Allocate Receipt" onSubmit={submit} submitLabel="Allocate" submitting={busy}
      submitDisabled={!target || !credit || !(Number(amount) > 0) || Number(amount) > cap}>
      <Form.Group className="mb-2">
        <Form.Label className="fs-12 fw-semibold">Open Item</Form.Label>
        <UniversalSearchableDropdown showIcon={false} value={item} onChange={(e) => setItem(e.target.value)}
          options={items.map((i) => ({ value: i.id, label: `${i.number} · open ${money(i.open)} ${i.currency}` }))} />
      </Form.Group>
      <Form.Group className="mb-2">
        <Form.Label className="fs-12 fw-semibold">Receipt</Form.Label>
        <UniversalSearchableDropdown showIcon={false} value={receipt} onChange={(e) => setReceipt(e.target.value)}
          options={credits.map((c) => ({ value: c.id, label: `${c.receipt_no} · ${c.receipt_type.toLowerCase()} · free ${money(c.free)} ${c.currency}` }))} />
      </Form.Group>
      <Form.Group>
        <Form.Label className="fs-12 fw-semibold">Amount</Form.Label>
        <Form.Control type="number" min="0" step="0.01" value={amount} isInvalid={Number(amount) > cap} onChange={(e) => setAmount(e.target.value)} />
        <Form.Text className="fs-11 text-muted">At most {money(cap)}. Advance money is moved to receivables with a voucher for Finance.</Form.Text>
      </Form.Group>
    </AppModal>
  )
}

/** Preview the oldest-first matches, then apply them. */
const AutoMatchModal = ({ show, onHide, customer, onDone }) => {
  const [plan, setPlan] = useState(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!show) return
    setPlan(null)
    collectionsApi.autoMatch(customer, false).then((r) => setPlan(r?.data?.plan || [])).catch((err) => showToast(err.message, 'danger'))
  }, [show, customer])
  const apply = async () => {
    setBusy(true)
    try {
      const res = await collectionsApi.autoMatch(customer, true)
      showToast(res?.message || 'Matched', 'success')
      onDone(res.data)
    } catch (err) {
      showToast(err.message || 'Could not match', 'danger')
    } finally {
      setBusy(false)
    }
  }
  return (
    <AppModal show={show} onHide={onHide} title="Auto-match (oldest first)" size="lg" onSubmit={apply} submitLabel="Apply Matches"
      submitting={busy} submitDisabled={!plan?.length} loading={plan === null}>
      {plan && (plan.length === 0 ? <Alert variant="info" className="fs-13 mb-0">Nothing to match: no free receipt money in the currency of an open item.</Alert> : (
        <Table bordered size="sm" className="fs-13 mb-0">
          <thead className="table-light"><tr><th>Open Item</th><th>Due</th><th>Receipt</th><th className="text-end">Amount</th></tr></thead>
          <tbody>{plan.map((p, i) => (
            <tr key={i}><td className="font-monospace">{p.item.number}</td><td>{p.item.due_date || '—'}</td><td className="font-monospace">{p.receipt}</td>
              <td className="text-end font-monospace">{money(p.amount)}</td></tr>
          ))}</tbody>
          <tfoot><tr className="fw-semibold"><td colSpan={3} className="text-end">Total</td><td className="text-end font-monospace">{money(sumOf(plan, 'amount'))}</td></tr></tfoot>
        </Table>
      ))}
    </AppModal>
  )
}

const EMPTY_CERT = { certificate_type: 'VDS', certificate_no: '', certificate_date: '', amount: '', tax_code: '', notes: '' }

/** A VDS / AIT certificate from the customer and the invoices it settles. */
const CertificateModal = ({ show, onHide, company, customer, items, onDone }) => {
  const [form, setForm] = useState(EMPTY_CERT)
  const [split, setSplit] = useState({})
  const [codes, setCodes] = useState([])
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!show) return
    setForm({ ...EMPTY_CERT, certificate_date: new Date().toISOString().slice(0, 10) })
    setSplit({})
    certificateApi.lookups(company).then((r) => setCodes(r?.data?.tax_codes || [])).catch(() => setCodes([]))
  }, [show, company])
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const allocations = items.filter((i) => Number(split[i.id]) > 0).map((i) => ({ kind: i.kind, id: i.id, amount: split[i.id] }))
  const total = sumOf(allocations, 'amount')
  const balanced = Number(form.amount) > 0 && Math.abs(total - Number(form.amount)) < 0.005
  const wantedType = form.certificate_type === 'VDS' ? 'VDS_RECEIVABLE' : 'AIT_RECEIVABLE'

  const save = async (post) => {
    setBusy(true)
    try {
      const res = await certificateApi.create({ company, customer, ...form, tax_code: form.tax_code || null, allocations })
      if (post) await certificateApi.post(res.data.id)
      showToast(post ? 'Certificate posted' : 'Certificate saved as draft', 'success')
      onDone()
    } catch (err) {
      showToast(err.message || 'Could not save the certificate', 'danger')
    } finally {
      setBusy(false)
    }
  }
  return (
    <AppModal show={show} onHide={onHide} title="Withholding Certificate" size="lg" onSubmit={() => save(true)} submitLabel="Save & Post"
      submitting={busy} submitDisabled={!balanced || !form.certificate_no}
      extraFooterContent={<AppButton variant="soft-secondary" size="sm" disabled={busy || !form.certificate_no || !(Number(form.amount) > 0)} onClick={() => save(false)}>Save Draft</AppButton>}>
      <Row className="g-2 mb-3">
        <Col md={4}>
          <Form.Label className="fs-12 fw-semibold">Type</Form.Label>
          <UniversalSearchableDropdown showIcon={false} value={form.certificate_type} options={CERTIFICATE_TYPES}
            onChange={(e) => setForm((f) => ({ ...f, certificate_type: e.target.value, tax_code: '' }))} />
        </Col>
        <Col md={4}>
          <Form.Label className="fs-12 fw-semibold">Certificate No. <span className="text-danger">*</span></Form.Label>
          <Form.Control size="sm" value={form.certificate_no} onChange={set('certificate_no')} placeholder="e.g. Mushak-6.6 serial" />
        </Col>
        <Col md={4}>
          <Form.Label className="fs-12 fw-semibold">Date</Form.Label>
          <Form.Control size="sm" type="date" value={form.certificate_date} onChange={set('certificate_date')} />
        </Col>
        <Col md={4}>
          <Form.Label className="fs-12 fw-semibold">Amount <span className="text-danger">*</span></Form.Label>
          <Form.Control size="sm" type="number" min="0" step="0.01" value={form.amount} onChange={set('amount')} />
        </Col>
        <Col md={8}>
          <Form.Label className="fs-12 fw-semibold">Tax Code</Form.Label>
          <UniversalSearchableDropdown showIcon={false} value={form.tax_code} onChange={set('tax_code')} placeholder="Use the account in Sales Configuration"
            options={codes.filter((c) => c.tax_type === wantedType).map((c) => ({ value: c.id, label: `${c.code} — ${c.name}` }))} />
        </Col>
      </Row>
      <Table bordered size="sm" className="fs-13 align-middle mb-1">
        <thead className="table-light"><tr><th>Open Item</th><th className="text-end">Open</th><th style={{ width: 160 }}>Settle</th></tr></thead>
        <tbody>{items.map((i) => (
          <tr key={i.id}><td className="font-monospace">{i.number}</td><td className="text-end font-monospace">{money(i.open)}</td>
            <td><Form.Control size="sm" type="number" min="0" step="0.01" value={split[i.id] || ''} isInvalid={Number(split[i.id]) > Number(i.open)}
              onChange={(e) => setSplit((s) => ({ ...s, [i.id]: e.target.value }))} /></td></tr>
        ))}</tbody>
      </Table>
      <div className={`fs-12 ${balanced ? 'text-success' : 'text-muted'}`}>Allocated {money(total)} of {money(form.amount)}.</div>
    </AppModal>
  )
}

const CollectionsPage = () => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  const company = searchParams.get('company') || ''
  const customer = searchParams.get('customer') || ''
  const { loading: permissionsLoading, can } = useModulePermissions('collections', ['view', 'allocate', 'certificate'])
  const [companies, setCompanies] = useState([])
  const [state, setState] = useState(null)
  const [certificates, setCertificates] = useState([])
  const [loading, setLoading] = useState(false)
  const [tab, setTab] = useState('items')
  const [allocateFor, setAllocateFor] = useState(null)
  const [undo, setUndo] = useState(null)
  const [reverseCert, setReverseCert] = useState(null)
  const autoModal = useModal()
  const certModal = useModal()

  useEffect(() => {
    fetchCompanies().then((list) => {
      setCompanies(list)
      if (!list.some((c) => String(c.id) === String(company)) && list[0]?.id) patchUrl({ company: String(list[0].id) })
    }).catch((err) => showToast(err.message, 'danger'))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const load = useCallback(async () => {
    if (!customer) return setState(null)
    setLoading(true)
    try {
      const [res, certs] = await Promise.all([collectionsApi.customer(customer), certificateApi.fetch({ company, customer, page_size: 50 })])
      setState(res?.data || null)
      setCertificates(certs?.results || [])
    } catch (err) {
      showToast(err.message || 'Failed to load the customer', 'danger')
    } finally {
      setLoading(false)
    }
  }, [customer, company])
  useEffect(() => { load() }, [load])

  const refreshWith = (data) => { if (data?.open_items) setState(data); else load() }

  if (permissionsLoading) return <LoadingComponent subName="Sales Management" title="Collections" message="Loading..." />

  const items = state?.open_items || []
  const credits = state?.credits || []
  const overdue = items.filter((i) => i.overdue_days > 0)

  return (
    <PageAccessGuard featureName="collections" requiredAction="view">
      <PageTitle title="Collections" subName="Sales Management" />
      {/* The customer picker is the page's entry point, so it is never tucked away. */}
      <FilterContainer collapsible={false} defaultCollapsed={false}>
        <Row className="g-2 align-items-end">
          <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
            <CompanyFilter options={companies.map((c) => ({ value: String(c.id), label: c.company_name }))} value={company}
              onChange={(e) => patchUrl({ company: e.target.value, customer: '' })} />
          </Col>
          <Col xs={12} sm={6} md={5} lg={4}>
            {company && <CustomerPicker companyId={company} value={customer} onChange={(value) => patchUrl({ customer: value || '' })} />}
          </Col>
          <Col className="d-flex gap-2 justify-content-end">
            {customer && can.certificate && (
              <AppButton variant="soft-info" size="sm" icon="solar:document-add-broken" disabled={!items.length} onClick={certModal.show}>VDS / AIT Certificate</AppButton>
            )}
            {customer && can.allocate && (
              <AppButton variant="soft-primary" size="sm" icon="solar:magic-stick-3-broken" disabled={!items.length || !credits.length} onClick={autoModal.show}>Auto-match</AppButton>
            )}
          </Col>
        </Row>
      </FilterContainer>

      {!customer && <Alert variant="info" className="fs-13 mt-3">Choose a customer to see what they owe and what they have paid.</Alert>}
      {customer && loading && !state && <LoadingComponent subName="Sales Management" title="Collections" message="Loading..." />}
      {state && (
        <>
          <Row className="g-3 my-1">
            <Col sm={6} xl={3}><KpiTile label="Open Items" value={money(sumOf(items, 'open'))} icon="solar:bill-list-broken" variant="primary" sub={`${items.length} item(s)`} /></Col>
            <Col sm={6} xl={3}><KpiTile label="Overdue" value={money(sumOf(overdue, 'open'))} icon="solar:alarm-broken" variant={overdue.length ? 'danger' : 'success'} sub={`${overdue.length} item(s)`} /></Col>
            <Col sm={6} xl={3}><KpiTile label="Unmatched Receipts" value={money(sumOf(credits, 'free'))} icon="solar:wallet-money-broken" variant="info" sub={`${credits.length} receipt(s)`} /></Col>
            <Col sm={6} xl={3}><KpiTile label="Certificates" value={certificates.filter((c) => c.status === 'POSTED').length} icon="solar:document-text-broken" variant="secondary" /></Col>
          </Row>
          <Card className="border-0 shadow-sm">
            <CardTabs activeKey={tab} onSelect={setTab} tabs={[
              { eventKey: 'items', label: 'Open Items', icon: 'solar:bill-list-broken', badge: items.length },
              { eventKey: 'credits', label: 'Receipts', icon: 'solar:wallet-money-broken', badge: credits.length },
              { eventKey: 'settlements', label: 'Recent Settlements', icon: 'solar:history-broken', badge: state.settlements.length },
              { eventKey: 'certificates', label: 'Certificates', icon: 'solar:document-text-broken', badge: certificates.length },
            ]} />
            <CardBody className="p-3">
              {tab === 'items' && (items.length === 0 ? <div className="text-muted fs-13">Nothing open. 🎉</div> : (
                <Table bordered hover size="sm" className="fs-13 align-middle mb-0">
                  <thead className="table-light"><tr><th>Item</th><th>Date</th><th>Due</th><th className="text-end">Total</th><th className="text-end">Open</th><th /></tr></thead>
                  <tbody>{items.map((i) => (
                    <tr key={`${i.kind}-${i.id}`}>
                      <td><span className="font-monospace">{i.number}</span> <span className="text-muted fs-11">{i.kind === 'ipc' ? 'IPC' : 'invoice'}</span></td>
                      <td>{i.date}</td>
                      <td className={i.overdue_days ? 'text-danger fw-semibold' : ''}>{i.due_date || '—'}{i.overdue_days ? ` (${i.overdue_days}d)` : ''}</td>
                      <td className="text-end font-monospace">{money(i.total)} {i.currency}</td>
                      <td className="text-end font-monospace fw-semibold">{money(i.open)}</td>
                      <td className="text-end">{can.allocate && credits.length > 0 && (
                        <AppButton size="sm" variant="soft-primary" onClick={() => setAllocateFor(i.id)}>Allocate</AppButton>)}</td>
                    </tr>
                  ))}</tbody>
                </Table>
              ))}
              {tab === 'credits' && (credits.length === 0 ? <div className="text-muted fs-13">No posted receipts with money left to match.</div> : (
                <Table bordered size="sm" className="fs-13 mb-0">
                  <thead className="table-light"><tr><th>Receipt</th><th>Type</th><th>Date</th><th className="text-end">Amount</th><th className="text-end">Held for Orders</th><th className="text-end">Free</th></tr></thead>
                  <tbody>{credits.map((c) => (
                    <tr key={c.id}><td className="font-monospace">{c.receipt_no}</td><td>{c.receipt_type === 'ADVANCE' ? 'Advance' : 'Customer'}</td><td>{c.receipt_date}</td>
                      <td className="text-end font-monospace">{money(c.amount)} {c.currency}</td><td className="text-end font-monospace">{money(c.held_for_orders)}</td>
                      <td className="text-end font-monospace fw-semibold">{money(c.free)}</td></tr>
                  ))}</tbody>
                </Table>
              ))}
              {tab === 'settlements' && (state.settlements.length === 0 ? <div className="text-muted fs-13">No settlements yet.</div> : (
                <Table bordered size="sm" className="fs-13 mb-0">
                  <thead className="table-light"><tr><th>Date</th><th>Item</th><th>From</th><th>Reference</th><th className="text-end">Amount</th><th className="text-end">FX</th><th>Status</th><th /></tr></thead>
                  <tbody>{state.settlements.map((s) => (
                    <tr key={s.id} className={s.status !== 'ACTIVE' ? 'text-muted' : ''}>
                      <td>{s.date}</td><td className="font-monospace">{s.target}</td><td>{s.source_display}</td><td className="font-monospace">{s.reference}</td>
                      <td className="text-end font-monospace">{money(s.amount)}</td><td className="text-end font-monospace">{Number(s.fx_difference) ? money(s.fx_difference) : '—'}</td>
                      <td>{s.status === 'ACTIVE' ? 'Active' : 'Undone'}</td>
                      <td className="text-end">{s.can_unallocate && can.allocate && (
                        <AppButton size="sm" variant="link" className="text-danger p-0" onClick={() => setUndo(s)}>Unallocate</AppButton>)}</td>
                    </tr>
                  ))}</tbody>
                </Table>
              ))}
              {tab === 'certificates' && (certificates.length === 0 ? <div className="text-muted fs-13">No certificates recorded.</div> : (
                <Table bordered size="sm" className="fs-13 mb-0">
                  <thead className="table-light"><tr><th>Document</th><th>Type</th><th>Certificate No.</th><th>Date</th><th className="text-end">Amount</th><th>Voucher</th><th>Status</th><th /></tr></thead>
                  <tbody>{certificates.map((c) => (
                    <tr key={c.id}>
                      <td className="font-monospace">{c.document_no}</td><td>{c.certificate_type}</td><td>{c.certificate_no}</td><td>{c.certificate_date}</td>
                      <td className="text-end font-monospace">{money(c.amount)}</td><td className="font-monospace">{c.voucher_no || '—'}</td>
                      <td><StatusBadge value={c.status} status_display={labelOf(CERTIFICATE_STATUSES, c.status)} /></td>
                      <td className="text-end">
                        {c.status === 'DRAFT' && can.certificate && (
                          <AppButton size="sm" variant="link" className="p-0" onClick={async () => {
                            try { await certificateApi.post(c.id); showToast('Certificate posted', 'success'); load() } catch (err) { showToast(err.message, 'danger') }
                          }}>Post</AppButton>)}
                        {c.status === 'POSTED' && can.certificate && (
                          <AppButton size="sm" variant="link" className="text-danger p-0" onClick={() => setReverseCert(c)}>Reverse</AppButton>)}
                      </td>
                    </tr>
                  ))}</tbody>
                </Table>
              ))}
            </CardBody>
          </Card>
        </>
      )}

      <AllocateModal show={Boolean(allocateFor)} onHide={() => setAllocateFor(null)} customer={customer} items={items} credits={credits}
        initialItem={allocateFor} onDone={(data) => { setAllocateFor(null); refreshWith(data) }} />
      <AutoMatchModal show={autoModal.open} onHide={autoModal.hide} customer={customer} onDone={(data) => { autoModal.hide(); refreshWith(data) }} />
      <CertificateModal show={certModal.open} onHide={certModal.hide} company={company} customer={customer} items={items.filter((i) => i.currency === items[0]?.currency)}
        onDone={() => { certModal.hide(); load() }} />
      <ReasonModal show={Boolean(undo)} onHide={() => setUndo(null)} title="Unallocate" submitLabel="Unallocate" reasonRequired={false}
        message={undo ? `Take ${money(undo.amount)} of ${undo.reference} off ${undo.target}? Any settlement voucher is reversed.` : ''}
        onSubmit={async ({ reason }) => {
          try { const res = await collectionsApi.unallocate(undo.id, reason); showToast(res?.message || 'Undone', 'success'); setUndo(null); refreshWith(res.data) } catch (err) { showToast(err.message, 'danger') }
        }} />
      <ReasonModal show={Boolean(reverseCert)} onHide={() => setReverseCert(null)} title="Reverse Certificate" submitLabel="Reverse"
        message="The certificate voucher is undone and the invoices it settled are open again."
        onSubmit={async ({ reason }) => {
          try { await certificateApi.action(reverseCert.id, 'reverse', { reason }); showToast('Certificate reversed', 'success'); setReverseCert(null); load() } catch (err) { showToast(err.message, 'danger') }
        }} />
    </PageAccessGuard>
  )
}

export default CollectionsPage
