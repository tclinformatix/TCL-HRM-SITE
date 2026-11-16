'use client'

import { useCallback, useEffect, useState } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { Alert, Card, CardBody, Col, Row, Table } from 'react-bootstrap'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import StatusBadge from '@/components/ui/StatusBadge'
import AppButton from '@/components/ui/AppButton'
import AppModal from '@/components/ui/AppModal'
import CardTabs from '@/components/ui/CardTabs'
import KpiTile from '@/components/ui/KpiTile'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard'
import IntercompanyLinkField from '@/components/sales/IntercompanyLinkField'
import DirectInvoiceModal from '@/components/sales/DirectInvoiceModal'
import NewReturnModal from '@/components/sales/NewReturnModal'
import { CreditFromInvoiceModal, NoteModal } from '@/components/sales/NoteModals'
import { InvoiceMargin, ServicePeriodsModal } from '@/components/sales/InvoiceRevenueParts'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { DocumentLinesTable, ReasonModal } from '@/components/sales/DocumentParts'
import { SalesTotals } from '@/components/sales/SalesLinesEditor'
import { salesInvoiceApi } from '@/components/sales/salesApi'
import { INVOICE_SOURCES, INVOICE_STATUSES, PAYMENT_STATUSES, labelOf, money, printNode } from '@/components/sales/salesHelpers'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'

const ACTIONS = ['view', 'update', 'delete', 'submit', 'reverse', 'cancel', 'audit-view']
const EDITABLE = ['DRAFT', 'REJECTED']
const CONFIRM = {
  submit: { label: 'Submit for Approval', variant: 'success', icon: 'solar:check-circle-broken', message: 'Send this invoice to its approvers? It posts to the customer\'s account when approved.' },
  delete: { label: 'Delete', variant: 'danger', icon: 'solar:trash-bin-trash-broken', message: 'Delete this draft invoice? What it billed goes back to the order or delivery.' },
}
const REASONS = {
  reverse: { title: 'Reverse Invoice', label: 'Reverse', path: 'reverse', required: true, message: 'The invoice voucher is undone and its quantities can be billed again. Unallocate receipts first.' },
  cancel: { title: 'Cancel Invoice', label: 'Cancel Invoice', path: 'cancel', required: false, message: 'The draft is dropped; what it billed goes back to the order or delivery.' },
}

const printMushak = () => printNode('mushak-print', 'Mushak-6.3')

/** Mushak-6.3 tax invoice (print view; the server PDF arrives with the document PDFs in Phase 8). */
const MushakModal = ({ show, onHide, id }) => {
  const [data, setData] = useState(null)
  useEffect(() => {
    if (!show) return
    setData(null)
    salesInvoiceApi.get(id, 'mushak').then((r) => setData(r?.data || null)).catch((err) => showToast(err.message, 'danger'))
  }, [show, id])
  return (
    <AppModal show={show} onHide={onHide} title="Tax Invoice (Mushak-6.3)" size="xl" submitLabel="Print" onSubmit={printMushak} loading={!data}>
      {data && (
        <div className="fs-12" id="mushak-print">
          <div className="text-center mb-3">
            <div className="fw-bold">Government of the People&apos;s Republic of Bangladesh · National Board of Revenue</div>
            <div className="fs-14 fw-bold">TAX INVOICE</div>
            <div>[See clauses (c) and (f) of Sub-Rule (1) of Rule 40] · <strong>Mushak-6.3</strong></div>
          </div>
          <Row className="mb-2">
            <Col xs={6}>
              <div>Registered person: <strong>{data.seller.name}</strong></div>
              <div>BIN: <span className="font-monospace">{data.seller.bin || '—'}</span></div>
              <div>Address: {data.seller.address || '—'}</div>
            </Col>
            <Col xs={6} className="text-end">
              <div>Challan no.: <span className="font-monospace">{data.challan_no}</span></div>
              <div>Date of issue: {data.issue_date}</div>
              <div>Time of issue: {data.issue_time ? new Date(data.issue_time).toLocaleTimeString() : '—'}</div>
            </Col>
          </Row>
          <Row className="mb-3">
            <Col xs={6}>
              <div>Buyer: <strong>{data.buyer.name}</strong></div>
              <div>BIN: <span className="font-monospace">{data.buyer.bin || '—'}</span></div>
              <div>Address: {data.buyer.address || '—'}</div>
            </Col>
            <Col xs={6} className="text-end">
              <div>Destination: {data.delivery_destination || '—'}</div>
              <div>Vehicle no.: {data.vehicle_no || '—'}</div>
            </Col>
          </Row>
          <Table bordered size="sm">
            <thead className="table-light"><tr><th>#</th><th>Description of goods / services</th><th>Unit</th><th className="text-end">Qty</th>
              <th className="text-end">Unit price</th><th className="text-end">Total price</th><th className="text-end">Discount</th>
              <th className="text-end">Taxable value</th><th className="text-end">VAT rate</th><th className="text-end">VAT</th><th className="text-end">Total incl. VAT</th></tr></thead>
            <tbody>{data.lines.map((l) => (
              <tr key={l.line_no}><td>{l.line_no}</td><td>{l.description}</td><td>{l.uom}</td><td className="text-end">{Number(l.quantity)}</td>
                <td className="text-end">{money(l.unit_price)}</td><td className="text-end">{money(l.value)}</td><td className="text-end">{money(l.discount)}</td>
                <td className="text-end">{money(l.taxable_value)}</td><td className="text-end">{Number(l.vat_rate)}%</td><td className="text-end">{money(l.vat)}</td>
                <td className="text-end fw-semibold">{money(l.total)}</td></tr>
            ))}</tbody>
            <tfoot><tr className="fw-semibold"><td colSpan={5} className="text-end">Total</td><td className="text-end">{money(data.totals.value)}</td>
              <td className="text-end">{money(data.totals.discount)}</td><td className="text-end">{money(data.totals.taxable_value)}</td><td />
              <td className="text-end">{money(data.totals.vat)}</td><td className="text-end">{money(data.totals.total)}</td></tr></tfoot>
          </Table>
          {data.currency && Number(data.exchange_rate) !== 1 && <div className="text-muted">Currency {data.currency} at {Number(data.exchange_rate)}</div>}
          <Row className="mt-5"><Col xs={{ span: 4, offset: 8 }} className="text-center">____________________<div>Name and signature of the authorised person</div></Col></Row>
        </div>
      )}
    </AppModal>
  )
}

const SalesInvoiceDetailPage = () => {
  const { id } = useParams()
  const router = useRouter()
  const company = useSearchParams().get('company') || ''
  const { loading: permissionsLoading, can } = useModulePermissions('sales-invoices', ACTIONS)
  const [doc, setDoc] = useState(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('lines')
  const [confirm, setConfirm] = useState(null)
  const [reason, setReason] = useState(null)
  const [busy, setBusy] = useState(false)
  const editModal = useModal()
  const mushakModal = useModal()
  const creditModal = useModal()
  const debitModal = useModal()
  const periodsModal = useModal()
  const [returnFrom, setReturnFrom] = useState(null)
  const [pickDelivery, setPickDelivery] = useState(false)
  const [picked, setPicked] = useState('')
  const { can: canReturn } = useModulePermissions('sales-returns', ['create'])
  const { can: canCredit } = useModulePermissions('credit-notes', ['create'])
  const { can: canDebit } = useModulePermissions('debit-notes', ['create'])
  const { can: canRevenue } = useModulePermissions('revenue', ['view'])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await salesInvoiceApi.detail(id)
      setDoc(res?.data || null)
    } catch (err) {
      showToast(err.message || 'Failed to load invoice', 'danger')
    } finally {
      setLoading(false)
    }
  }, [id])
  useEffect(() => { load() }, [load])

  const goTo = (path) => router.push(`${path}?company=${company}`)

  const run = async () => {
    setBusy(true)
    try {
      if (confirm === 'delete') {
        await salesInvoiceApi.remove(id)
        showToast('Invoice deleted', 'success')
        return goTo('/sales-management/sales-invoices')
      }
      const res = await salesInvoiceApi.submit(id)
      showToast(res?.message || 'Submitted', 'success')
      setConfirm(null)
      load()
    } catch (err) {
      showToast(err.message || 'Action failed', 'danger')
    } finally {
      setBusy(false)
    }
  }

  if (permissionsLoading || loading) return <LoadingComponent subName="Sales Management" title="Sales Invoice" message="Loading..." />
  if (!doc) return <div className="p-4 text-muted">Invoice not found.</div>

  const status = doc.status
  const editable = EDITABLE.includes(status)
  const posted = status === 'POSTED'
  const button = (key, label, variant, icon, onClick) => (
    <AppButton key={key} variant={`soft-${variant}`} size="sm" icon={icon} onClick={onClick}><span>{label}</span></AppButton>
  )

  return (
    <PageAccessGuard featureName="sales-invoices" requiredAction="view">
      <PageTitle title="Sales Invoice Details" subName="Sales Management" />
      <DetailsPageHeader
        record={{ id: doc.id, status, status_display: labelOf(INVOICE_STATUSES, status) }}
        can={{ update: can.update, auditView: can.auditView }}
        modelName="Sales Invoice"
        title={<span className="font-monospace">{doc.invoice_no}</span>}
        subTitle={`${labelOf(INVOICE_SOURCES, doc.source)} · ${doc.customer_name}`}
        onBack={() => goTo('/sales-management/sales-invoices')}
        actions={['history']}
        canHistory={can.auditView}
        showDelete={false}
        historyFetchData={() => salesInvoiceApi.history(id)}
        historyModelName={`Sales Invoice: ${doc.invoice_no}`}
        signatory_details={doc.signatory_details ?? {}}
        signatory_history={doc.signatory_history ?? {}}
        signatoryModelName="salesinvoice"
        signatoryObjectId={doc.id}
        signatoryStatus={status}
        onSignatorySuccess={load}
        extraActions={
          <>
            {editable && doc.source === 'DIRECT' && can.update && button('edit', 'Edit', 'warning', 'solar:pen-2-broken', editModal.show)}
            {editable && can.update && button('periods', 'Service Periods', 'secondary', 'solar:calendar-broken', periodsModal.show)}
            {button('mushak', 'Mushak-6.3', 'info', 'solar:printer-broken', mushakModal.show)}
            {status === 'DRAFT' && can.delete && button('delete', 'Delete', 'danger', 'solar:trash-bin-trash-broken', () => setConfirm('delete'))}
            {editable && can.cancel && button('cancel', 'Cancel', 'danger', 'solar:close-circle-broken', () => setReason('cancel'))}
            {posted && Number(doc.settled_amount) === 0 && can.reverse && button('reverse', 'Reverse', 'danger', 'solar:undo-left-round-broken', () => setReason('reverse'))}
            {posted && doc.deliveries.length > 0 && canReturn.create && button('return', 'Return Goods', 'warning', 'solar:undo-left-round-broken',
              () => (doc.deliveries.length === 1 ? setReturnFrom(doc.deliveries[0].id) : setPickDelivery(true)))}
            {posted && canCredit.create && button('credit', 'Credit Note', 'secondary', 'solar:card-recive-broken', creditModal.show)}
            {posted && canDebit.create && button('debit', 'Debit Note', 'secondary', 'solar:card-send-broken', debitModal.show)}
            {posted && Number(doc.open_amount) > 0 && button('collect', 'Collect', 'primary', 'solar:wallet-money-broken',
              () => router.push(`/sales-management/collections?company=${company || doc.company}&customer=${doc.customer}`))}
            {editable && can.submit && button('submit', 'Submit for Approval', 'success', 'solar:check-circle-broken', () => setConfirm('submit'))}
          </>
        }
      />

      {status === 'REJECTED' && doc.rejection_reason && <Alert variant="danger" className="fs-13"><strong>Rejected:</strong> {doc.rejection_reason}</Alert>}
      {doc.is_overdue && <Alert variant="warning" className="fs-13">Overdue since {doc.due_date}: {money(doc.open_amount)} still open.</Alert>}

      <Row className="g-3 mb-3">
        <Col sm={6} xl={3}><KpiTile label="Invoice Total" value={money(doc.grand_total)} icon="solar:bill-list-broken" variant="primary"
          sub={doc.currency_code && Number(doc.exchange_rate) !== 1 ? `${doc.currency_code} @ ${Number(doc.exchange_rate)}` : undefined} /></Col>
        <Col sm={6} xl={3}><KpiTile label="Settled" value={money(doc.settled_amount)} icon="solar:wallet-money-broken" variant="success"
          sub={posted ? labelOf(PAYMENT_STATUSES, doc.payment_status) : undefined} /></Col>
        <Col sm={6} xl={3}><KpiTile label="Open" value={money(doc.open_amount)} icon="solar:hourglass-broken" variant={doc.is_overdue ? 'danger' : 'warning'}
          sub={doc.due_date ? `due ${doc.due_date}` : undefined} /></Col>
        <Col sm={6} xl={3}><KpiTile label="Voucher" value={doc.voucher_no || '—'} icon="solar:document-text-broken" variant="secondary"
          sub={doc.voucher_status ? doc.voucher_status.toLowerCase() : undefined} /></Col>
      </Row>

      <Row className="gy-3">
        <Col lg={8}>
          <DetailsCard title="Invoice" className="h-100">
            <DetailsField label="Customer" value={`${doc.customer_name} (${doc.customer_code})`} xl={6} lg={6} />
            <DetailsField label="Reference" value={doc.customer_reference} xl={6} lg={6} />
            <DetailsField label="Date" value={doc.document_date} xl={4} lg={4} />
            <DetailsField label="Due" value={doc.due_date} xl={4} lg={4} />
            <DetailsField label="Payment Term" value={doc.payment_term_name} xl={4} lg={4} />
            <DetailsField label="Sales Order" value={doc.order_no} xl={4} lg={4} />
            <IntercompanyLinkField summary={doc.intercompany} />
            <DetailsField label="Ship To" value={doc.ship_to_label} xl={4} lg={4} />
            <DetailsField label="Salesperson" value={doc.salesperson_name} xl={4} lg={4} />
            <DetailsField label="Mushak-6.3 Serial" value={doc.vat_challan_no || doc.invoice_no} xl={4} lg={4} />
            {doc.milestone_percent && <DetailsField label="Milestone" value={`${Number(doc.milestone_percent)}% of the order`} xl={4} lg={4} />}
            {doc.warehouse_name && <DetailsField label="Goods From" value={doc.warehouse_name} xl={4} lg={4} />}
            {[['Notes', doc.notes], ['Reversal Reason', doc.reverse_reason], ['Cancel Reason', doc.cancel_reason]]
              .filter(([, v]) => v).map(([label, v]) => <DetailsField key={label} label={label} value={v} xl={12} lg={12} />)}
          </DetailsCard>
        </Col>
        <Col lg={4}>
          <DetailsCard title="Totals" className="h-100">
            <Col xs={12}><SalesTotals totals={{ gross: doc.gross_amount, discount: doc.discount_amount, net: doc.net_amount, tax: doc.tax_amount, total: doc.grand_total }} /></Col>
          </DetailsCard>
        </Col>
        <Col xs={12}>
          <Card className="border-0 shadow-sm">
            <CardTabs activeKey={tab} onSelect={setTab} tabs={[
              { eventKey: 'lines', label: 'Lines', icon: 'solar:list-check-broken', badge: doc.lines.length },
              { eventKey: 'deliveries', label: 'Deliveries', icon: 'solar:delivery-broken', badge: doc.deliveries.length },
              { eventKey: 'settlements', label: 'Settlements', icon: 'solar:wallet-money-broken', badge: doc.settlements.filter((s) => s.status === 'ACTIVE').length },
              { eventKey: 'margin', label: 'Margin', icon: 'solar:graph-up-broken', visible: Boolean(canRevenue.view) },
            ]} />
            <CardBody className="p-3">
              {tab === 'lines' && (
                <DocumentLinesTable lines={doc.lines} extra={[
                  { key: 'src', label: 'From', render: (l) => l.delivery_no || l.order_no || '—' },
                  ...(doc.lines.some((l) => l.service_start)
                    ? [{ key: 'period', label: 'Service Period', render: (l) => (l.service_start ? `${l.service_start} – ${l.service_end}` : '—') }] : []),
                ]} />
              )}
              {tab === 'margin' && <InvoiceMargin invoiceId={doc.id} />}
              {tab === 'deliveries' && (doc.deliveries.length === 0 ? <div className="text-muted fs-13">Not billed from deliveries.</div> : (
                <Table size="sm" className="fs-13 mb-0"><tbody>{doc.deliveries.map((d) => (
                  <tr key={d.id} className="cursor-pointer" onClick={() => goTo(`/sales-management/deliveries/${d.id}`)}>
                    <td className="font-monospace">{d.delivery_no}</td><td>{d.delivery_date}</td><td>{d.vehicle_no || '—'}</td>
                    <td className="text-end"><StatusBadge value={d.status} /></td></tr>
                ))}</tbody></Table>
              ))}
              {tab === 'settlements' && (doc.settlements.length === 0 ? <div className="text-muted fs-13">Nothing set against this invoice yet.</div> : (
                <Table bordered size="sm" className="fs-13 mb-0">
                  <thead className="table-light"><tr><th>Date</th><th>From</th><th>Reference</th><th className="text-end">Amount</th><th className="text-end">FX</th><th>Voucher</th><th>Status</th></tr></thead>
                  <tbody>{doc.settlements.map((s) => (
                    <tr key={s.id} className={s.status !== 'ACTIVE' ? 'text-muted text-decoration-line-through' : ''}>
                      <td>{s.date}</td><td>{s.source_display}</td><td className="font-monospace">{s.reference}</td>
                      <td className="text-end font-monospace">{money(s.amount)}</td><td className="text-end font-monospace">{Number(s.fx_difference) ? money(s.fx_difference) : '—'}</td>
                      <td className="font-monospace">{s.voucher_no || '—'}</td><td>{s.status === 'ACTIVE' ? 'Active' : 'Undone'}</td></tr>
                  ))}</tbody>
                </Table>
              ))}
            </CardBody>
          </Card>
        </Col>
      </Row>

      <DirectInvoiceModal show={editModal.open} onHide={editModal.hide} companyId={company || doc.company} invoiceId={doc.id}
        onSaved={() => { editModal.hide(); load() }} />
      <MushakModal show={mushakModal.open} onHide={mushakModal.hide} id={id} />
      <ServicePeriodsModal show={periodsModal.open} onHide={periodsModal.hide} invoice={doc} onSaved={() => { periodsModal.hide(); load() }} />
      <NewReturnModal show={Boolean(returnFrom)} onHide={() => setReturnFrom(null)} companyId={company || doc.company} deliveryId={returnFrom}
        invoiceId={doc.id} onCreated={(r) => { setReturnFrom(null); if (r?.id) goTo(`/sales-management/sales-returns/${r.id}`) }} />
      <AppModal show={pickDelivery} onHide={() => setPickDelivery(false)} title="Return Goods From" submitLabel="Continue"
        onSubmit={() => { setPickDelivery(false); setReturnFrom(picked) }} submitDisabled={!picked}>
        <UniversalSearchableDropdown showIcon={false} value={picked} placeholder="Choose the delivery"
          options={doc.deliveries.map((d) => ({ value: d.id, label: `${d.delivery_no} · ${d.delivery_date}` }))}
          onChange={(e) => setPicked(e.target.value)} />
      </AppModal>
      <CreditFromInvoiceModal show={creditModal.open} onHide={creditModal.hide} invoiceId={doc.id}
        onCreated={(n) => { creditModal.hide(); if (n?.id) goTo(`/sales-management/credit-notes/${n.id}`) }} />
      <NoteModal kind="debit" show={debitModal.open} onHide={debitModal.hide} companyId={company || doc.company}
        invoice={{ id: doc.id, invoice_no: doc.invoice_no, customer: doc.customer }}
        onSaved={(n) => { debitModal.hide(); if (n?.id) goTo(`/sales-management/debit-notes/${n.id}`) }} />
      <ReasonModal show={Boolean(reason)} onHide={() => setReason(null)} title={reason ? REASONS[reason].title : ''}
        submitLabel={reason ? REASONS[reason].label : ''} variant="danger" message={reason ? REASONS[reason].message : ''}
        reasonRequired={reason ? REASONS[reason].required : true}
        onSubmit={async ({ reason: text }) => {
          try {
            const res = await salesInvoiceApi.action(id, REASONS[reason].path, { reason: text })
            showToast(res?.message || 'Done', 'success')
            setReason(null)
            load()
          } catch (err) { showToast(err.message || 'Action failed', 'danger') }
        }} />
      <ActionConfirmModal show={Boolean(confirm)} onHide={() => setConfirm(null)} onConfirm={run} actionName={confirm ? CONFIRM[confirm].label : ''}
        variant={confirm ? CONFIRM[confirm].variant : 'primary'} icon={confirm ? CONFIRM[confirm].icon : undefined}
        message={confirm ? CONFIRM[confirm].message : ''} itemName={doc.invoice_no} submitting={busy} />
    </PageAccessGuard>
  )
}

export default SalesInvoiceDetailPage
