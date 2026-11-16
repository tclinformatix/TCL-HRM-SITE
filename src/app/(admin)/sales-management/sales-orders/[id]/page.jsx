'use client'

import { useCallback, useEffect, useState } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { Alert, Card, CardBody, Col, Form, Row, Table } from 'react-bootstrap'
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
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import SalesOrderModal from '@/components/sales/SalesOrderModal'
import OrderModal from '@/components/production/OrderModal'
import NewInvoiceModal from '@/components/sales/NewInvoiceModal'
import { DocumentLinesTable, PickLinesModal, ReasonModal } from '@/components/sales/DocumentParts'
import { SalesTotals } from '@/components/sales/SalesLinesEditor'
import { deliveryApi, salesInvoiceApi, salesOrderApi } from '@/components/sales/salesApi'
import { DELIVERY_STATUSES, INVOICE_STATUSES, ORDER_STATUSES, ORDER_TYPES, labelOf, money } from '@/components/sales/salesHelpers'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'

const ACTIONS = ['view', 'create', 'update', 'delete', 'submit', 'hold', 'close', 'cancel', 'override-credit', 'audit-view']
const EDITABLE = ['DRAFT', 'REJECTED', 'CREDIT_HOLD']
const AMENDABLE = ['APPROVED', 'PARTIALLY_DELIVERED', 'ON_HOLD']
const CREDIT_LABELS = {
  NOT_CHECKED: 'Not checked yet',
NOT_REQUIRED: 'Not required',
PASSED: 'Within limit',
WARNED: 'Over limit (warned)',
  BLOCKED: 'Blocked',
RELEASED: 'Released by override',
}
const CONFIRM = {
  submit: { label: 'Submit for Approval', variant: 'success', icon: 'solar:check-circle-broken', message: 'Check the customer\'s credit and send this order to its approvers?' },
  unhold: { label: 'Lift Hold', variant: 'success', icon: 'solar:play-circle-broken', message: 'Lift the hold on this order?' },
  delete: { label: 'Delete', variant: 'danger', icon: 'solar:trash-bin-trash-broken', message: 'Delete this draft order?' },
}
const REASONS = {
  hold: { title: 'Put Order On Hold', label: 'Hold', variant: 'warning', path: 'hold', message: 'Reservations stay in place while the order is held.' },
  close: { title: 'Close Order', label: 'Close Order', variant: 'danger', path: 'close', message: 'Whatever is not delivered yet will not be, and reserved stock is released.' },
  cancel: { title: 'Cancel Order', label: 'Cancel Order', variant: 'danger', path: 'cancel', message: 'Only an order with nothing delivered or invoiced can be cancelled.' },
  release: { title: 'Release Credit Hold', label: 'Release & Submit', variant: 'success', path: 'release-credit', message: 'Lets the order past the credit limit and sends it to its approvers.' },
}

/** Set an advance receipt (or part of one) aside for this order. */
const LinkAdvanceModal = ({ show, onHide, orderId, onDone }) => {
  const [receipts, setReceipts] = useState([])
  const [receipt, setReceipt] = useState('')
  const [amount, setAmount] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!show) return
    setReceipt('')
    setAmount('')
    salesOrderApi.get(orderId, 'advance-receipts').then((r) => setReceipts(r?.data || [])).catch(() => setReceipts([]))
  }, [show, orderId])
  const picked = receipts.find((r) => r.id === receipt)
  const submit = async () => {
    if (!receipt) return showToast('Choose a receipt.', 'warning')
    setBusy(true)
    try {
      await salesOrderApi.action(orderId, 'link-advance', { receipt, amount: amount || null })
      showToast('Advance linked', 'success')
      onDone()
    } catch (err) {
      showToast(err.message || 'Could not link the advance', 'danger')
    } finally {
      setBusy(false)
    }
  }
  return (
    <AppModal show={show} onHide={onHide} title="Link Advance Receipt" onSubmit={submit} submitLabel="Link Advance" submitting={busy}>
      {receipts.length === 0 && <Alert variant="info" className="fs-13">No approved advance receipts from this customer have money free to link.</Alert>}
      <Form.Group className="mb-2">
        <Form.Label className="fs-12 fw-semibold">Advance Receipt</Form.Label>
        <UniversalSearchableDropdown showIcon={false} value={receipt} onChange={(e) => setReceipt(e.target.value)}
          options={receipts.filter((r) => Number(r.available) > 0).map((r) => ({ value: r.id, label: `${r.receipt_no} · ${r.receipt_date} · free ${money(r.available)}` }))} />
      </Form.Group>
      <Form.Group>
        <Form.Label className="fs-12 fw-semibold">Amount</Form.Label>
        <Form.Control type="number" min="0" step="0.01" value={amount} placeholder={picked ? `All that is free (${money(picked.available)})` : ''}
          onChange={(e) => setAmount(e.target.value)} />
      </Form.Group>
    </AppModal>
  )
}

/** Print just the proforma: copy its markup and the page's styles into a blank window. */
const printProforma = () => {
  const node = document.getElementById('proforma-print')
  const win = window.open('', '_blank', 'width=900,height=1000')
  if (!node || !win) return
  const styles = [...document.querySelectorAll('link[rel="stylesheet"], style')].map((el) => el.outerHTML).join('')
  win.document.write(`<!doctype html><html><head><title>Proforma Invoice</title>${styles}</head><body class="p-4">${node.outerHTML}</body></html>`)
  win.document.close()
  win.onload = () => { win.focus(); win.print() }
}

/** Printable proforma invoice (the PDF arrives with the document PDFs in Phase 8). */
const ProformaModal = ({ show, onHide, orderId }) => {
  const [data, setData] = useState(null)
  useEffect(() => {
    if (!show) return
    salesOrderApi.get(orderId, 'proforma').then((r) => setData(r?.data || null)).catch((err) => showToast(err.message || 'No proforma', 'danger'))
  }, [show, orderId])
  return (
    <AppModal show={show} onHide={onHide} title="Proforma Invoice" size="lg" submitLabel="Print" onSubmit={printProforma} loading={!data}>
      {data && (
        <div className="fs-13" id="proforma-print">
          <div className="d-flex justify-content-between mb-3">
            <div><h5 className="mb-0">{data.company}</h5><div className="text-muted">PROFORMA INVOICE</div></div>
            <div className="text-end"><div className="font-monospace">{data.order_no}</div><div>{data.date}</div></div>
          </div>
          <div className="mb-3">
            <div className="fw-semibold">{data.customer.name} ({data.customer.code})</div>
            <div>{data.customer.address}</div>
            <div className="text-muted">BIN {data.customer.bin || '—'} · TIN {data.customer.tin || '—'}</div>
            {data.ship_to && <div>Ship to: {data.ship_to}</div>}
          </div>
          <Table bordered size="sm">
            <thead className="table-light"><tr><th>#</th><th>Description</th><th className="text-end">Qty</th><th className="text-end">Price</th><th className="text-end">Discount</th><th className="text-end">VAT</th><th className="text-end">Total</th></tr></thead>
            <tbody>{data.lines.map((l) => (
              <tr key={l.line_no}><td>{l.line_no}</td><td>{l.description}</td><td className="text-end">{Number(l.quantity)} {l.uom}</td>
                <td className="text-end">{money(l.unit_price)}</td><td className="text-end">{money(l.discount)}</td>
                <td className="text-end">{money(l.vat)} ({Number(l.vat_rate)}%)</td><td className="text-end">{money(l.total)}</td></tr>
            ))}</tbody>
          </Table>
          <div className="d-flex justify-content-end"><SalesTotals totals={{ gross: data.totals.gross, discount: data.totals.discount, net: data.totals.net, tax: data.totals.vat, total: data.totals.total }} /></div>
          {Number(data.advance.requested) > 0 && (
            <Alert variant="warning" className="mt-3 fs-13 mb-0">
              Advance requested: <strong>{money(data.advance.requested)}</strong> · received {money(data.advance.linked)} · still due <strong>{money(data.advance.still_due)}</strong>
            </Alert>
          )}
          {data.terms && <div className="mt-3 text-muted">{data.terms}</div>}
        </div>
      )}
    </AppModal>
  )
}

const SalesOrderDetailPage = () => {
  const { id } = useParams()
  const router = useRouter()
  const company = useSearchParams().get('company') || ''
  const { loading: permissionsLoading, can } = useModulePermissions('sales-orders', ACTIONS)
  const { can: canDeliver } = useModulePermissions('deliveries', ['view', 'create'])
  const { can: canInvoice } = useModulePermissions('sales-invoices', ['view', 'create'])
  const { can: canProduce } = useModulePermissions('production-orders', ['create'])
  const [mtoLine, setMtoLine] = useState(null)
  const makeCell = (line) => {
    if (line.fulfilment !== 'MAKE_TO_ORDER') return '—'
    const open = ['APPROVED', 'PARTIALLY_DELIVERED'].includes(doc?.status) && Number(line.open_quantity) > 0
    return open && canProduce.create
      ? <AppButton size="sm" variant="soft-primary" icon="solar:factory-broken" onClick={() => setMtoLine(line)}>Make</AppButton>
      : 'Make to order'
  }
  const [deliveries, setDeliveries] = useState([])
  const [invoices, setInvoices] = useState([])
  const [deliverable, setDeliverable] = useState(null)
  const deliveryModal = useModal()
  const invoiceModal = useModal()
  const [doc, setDoc] = useState(null)
  const [availability, setAvailability] = useState([])
  const [loading, setLoading] = useState(true)
  const [confirm, setConfirm] = useState(null)
  const [reason, setReason] = useState(null)
  const [busy, setBusy] = useState(false)
  const [tab, setTab] = useState('lines')
  const editModal = useModal()
  const advanceModal = useModal()
  const proformaModal = useModal()
  const callOffModal = useModal()
  const [warehouses, setWarehouses] = useState([])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [detail, stock, dels, invs] = await Promise.all([
        salesOrderApi.detail(id), salesOrderApi.get(id, 'availability').catch(() => null),
        deliveryApi.fetch({ sales_order: id, page_size: 100 }).catch(() => null),
        salesInvoiceApi.fetch({ sales_order: id, page_size: 100 }).catch(() => null),
      ])
      setDoc(detail?.data || null)
      setAvailability(stock?.data || [])
      setDeliveries(dels?.results || [])
      setInvoices(invs?.results || [])
    } catch (err) {
      showToast(err.message || 'Failed to load order', 'danger')
    } finally {
      setLoading(false)
    }
  }, [id])
  useEffect(() => { load() }, [load])
  useEffect(() => {
    if (!deliveryModal.open || !doc) return setDeliverable(null)
    deliveryApi.orderLines(id).then((r) => setDeliverable(r?.data || [])).catch(() => setDeliverable([]))
    deliveryApi.lookups(doc.company).then((r) => setWarehouses(r?.data?.warehouses || [])).catch(() => setWarehouses([]))
  }, [deliveryModal.open, doc, id])
  useEffect(() => {
    if (!callOffModal.open || !doc) return
    salesOrderApi.lookups(doc.company).then((r) => setWarehouses(r?.data?.warehouses || [])).catch(() => setWarehouses([]))
  }, [callOffModal.open, doc])

  const goTo = (path) => router.push(`${path}?company=${company}`)

  const run = async () => {
    setBusy(true)
    try {
      if (confirm === 'delete') {
        await salesOrderApi.remove(id)
        showToast('Order deleted', 'success')
        return goTo('/sales-management/sales-orders')
      }
      const res = confirm === 'submit' ? await salesOrderApi.submit(id) : await salesOrderApi.action(id, confirm)
      showToast(res?.message || 'Done', res?.data?.status === 'CREDIT_HOLD' ? 'warning' : 'success')
      setConfirm(null)
      load()
    } catch (err) {
      showToast(err.message || 'Action failed', 'danger')
    } finally {
      setBusy(false)
    }
  }

  if (permissionsLoading || loading) return <LoadingComponent subName="Sales Management" title="Sales Order" message="Loading..." />
  if (!doc) return <div className="p-4 text-muted">Order not found.</div>

  const status = doc.status
  const editable = EDITABLE.includes(status)
  const amendable = AMENDABLE.includes(status)
  const open = ['APPROVED', 'PARTIALLY_DELIVERED'].includes(status)
  const nothingDone = doc.lines.every((l) => Number(l.delivered_quantity) === 0 && Number(l.invoiced_quantity) === 0)
  const shortages = availability.filter((a) => Number(a.shortage) > 0)
  const button = (key, label, variant, icon, onClick) => (
    <AppButton key={key} variant={`soft-${variant}`} size="sm" icon={icon} onClick={onClick}><span>{label}</span></AppButton>
  )

  return (
    <PageAccessGuard featureName="sales-orders" requiredAction="view">
      <PageTitle title="Sales Order Details" subName="Sales Management" />
      <DetailsPageHeader
        record={{ id: doc.id, status, status_display: labelOf(ORDER_STATUSES, status) }}
        can={{ update: can.update, auditView: can.auditView }}
        modelName="Sales Order"
        title={<span className="font-monospace">{doc.order_no}{doc.amendment_no ? ` · A${doc.amendment_no}` : ''}</span>}
        subTitle={`${labelOf(ORDER_TYPES, doc.order_type)} · ${doc.customer_name}`}
        onBack={() => goTo('/sales-management/sales-orders')}
        actions={['history']}
        canHistory={can.auditView}
        showDelete={false}
        historyFetchData={() => salesOrderApi.history(id)}
        historyModelName={`Sales Order: ${doc.order_no}`}
        signatory_details={doc.signatory_details ?? {}}
        signatory_history={doc.signatory_history ?? {}}
        signatoryModelName="salesorder"
        signatoryObjectId={doc.id}
        signatoryStatus={status}
        onSignatorySuccess={load}
        extraActions={
          <>
            {(editable || amendable) && can.update && button('edit', amendable ? 'Amend' : 'Edit', 'warning', 'solar:pen-2-broken', editModal.show)}
            {doc.order_type !== 'INTERNAL_PROJECT' && button('proforma', 'Proforma', 'info', 'solar:printer-broken', proformaModal.show)}
            {doc.order_type !== 'INTERNAL_PROJECT' && !['CANCELLED', 'CLOSED'].includes(status) && can.update
              && button('advance', 'Link Advance', 'info', 'solar:wallet-money-broken', advanceModal.show)}
            {status === 'DRAFT' && can.delete && button('delete', 'Delete', 'danger', 'solar:trash-bin-trash-broken', () => setConfirm('delete'))}
            {nothingDone && !['CANCELLED', 'CLOSED', 'DELIVERED', 'PENDING_APPROVAL'].includes(status) && can.cancel
              && button('cancel', 'Cancel', 'danger', 'solar:close-circle-broken', () => setReason('cancel'))}
            {amendable && can.close && button('close', 'Close', 'danger', 'solar:lock-keyhole-broken', () => setReason('close'))}
            {open && can.hold && button('hold', 'Hold', 'warning', 'solar:pause-circle-broken', () => setReason('hold'))}
            {status === 'ON_HOLD' && can.hold && button('unhold', 'Lift Hold', 'success', 'solar:play-circle-broken', () => setConfirm('unhold'))}
            {doc.order_type === 'BLANKET' && open && can.create && button('calloff', 'Call-off', 'primary', 'solar:cart-plus-broken', callOffModal.show)}
            {open && !['SERVICE', 'BLANKET'].includes(doc.order_type) && canDeliver.create
              && button('deliver', 'Create Delivery', 'primary', 'solar:delivery-broken', deliveryModal.show)}
            {['APPROVED', 'PARTIALLY_DELIVERED', 'DELIVERED', 'ON_HOLD', 'CLOSED'].includes(status) && !['INTERNAL_PROJECT', 'BLANKET'].includes(doc.order_type)
              && canInvoice.create && button('invoice', 'Create Invoice', 'primary', 'solar:bill-list-broken', invoiceModal.show)}
            {status === 'CREDIT_HOLD' && can.overrideCredit && button('release', 'Release Credit', 'success', 'solar:shield-check-broken', () => setReason('release'))}
            {['DRAFT', 'REJECTED'].includes(status) && can.submit && button('submit', 'Submit for Approval', 'success', 'solar:check-circle-broken', () => setConfirm('submit'))}
          </>
        }
      />

      {status === 'CREDIT_HOLD' && (
        <Alert variant="warning" className="fs-13">
          <strong>On credit hold.</strong> {doc.credit_message} {can.overrideCredit ? 'You may release it.' : 'Someone with the credit override permission has to release it, or reduce the order.'}
        </Alert>
      )}
      {shortages.length > 0 && amendable && (
        <Alert variant="info" className="fs-13">{shortages.length} line(s) could not be fully reserved — see Stock.</Alert>
      )}

      <Row className="g-3 mb-3">
        <Col sm={6} xl={3}><KpiTile label="Order Total" value={money(doc.grand_total)} icon="solar:cart-large-2-broken" variant="primary" /></Col>
        <Col sm={6} xl={3}><KpiTile label="Credit Check" value={CREDIT_LABELS[doc.credit_status] || doc.credit_status} icon="solar:shield-check-broken"
          variant={{ BLOCKED: 'danger', WARNED: 'warning', RELEASED: 'warning' }[doc.credit_status] || 'success'} /></Col>
        <Col sm={6} xl={3}><KpiTile label="Advance Received" value={money(doc.advance.linked)} icon="solar:wallet-money-broken" variant="info"
          sub={Number(doc.advance.requested) ? `of ${money(doc.advance.requested)} asked` : 'None asked'} /></Col>
        <Col sm={6} xl={3}><KpiTile label="Invoiced" value={money(doc.invoiced_amount)} icon="solar:bill-list-broken" variant="secondary" /></Col>
      </Row>

      <Row className="gy-3">
        <Col lg={8}>
          <DetailsCard title="Order" className="h-100">
            <DetailsField label="Customer" value={`${doc.customer_name} (${doc.customer_code})`} xl={6} lg={6} />
            <DetailsField label="Reference" value={doc.customer_reference} xl={6} lg={6} />
            <DetailsField label="Date" value={doc.document_date} xl={4} lg={4} />
            <DetailsField label="Requested Delivery" value={doc.requested_date} xl={4} lg={4} />
            <DetailsField label="Warehouse" value={doc.warehouse_name} xl={4} lg={4} />
            <DetailsField label="Payment Term" value={doc.payment_term_name} xl={4} lg={4} />
            <DetailsField label="Price List" value={doc.price_list_name || 'Automatic'} xl={4} lg={4} />
            <DetailsField label="Salesperson" value={doc.salesperson_name} xl={4} lg={4} />
            <DetailsField label="Ship To" value={doc.ship_to_label} xl={4} lg={4} />
            <DetailsField label="Project" value={doc.project_name} xl={4} lg={4} />
            <DetailsField label="Quotation" value={doc.quotation_no} xl={4} lg={4} />
            <IntercompanyLinkField summary={doc.intercompany} />
            {doc.blanket_order_no && <DetailsField label="Blanket Order" value={doc.blanket_order_no} xl={4} lg={4} />}
            {doc.valid_until && <DetailsField label="Call-offs Until" value={doc.valid_until} xl={4} lg={4} />}
            {doc.credit_release_reason && <DetailsField label="Credit Released" value={`${doc.credit_released_by_name || ''}: ${doc.credit_release_reason}`} xl={12} lg={12} />}
            {[['Hold Reason', doc.hold_reason], ['Close Reason', doc.close_reason], ['Cancel Reason', doc.cancel_reason], ['Rejection Reason', doc.rejection_reason]]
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
              { eventKey: 'stock', label: 'Stock', icon: 'solar:box-broken', badge: shortages.length },
              { eventKey: 'advances', label: 'Advances', icon: 'solar:wallet-money-broken', badge: doc.advances.length },
              ...(canDeliver.view ? [{ eventKey: 'deliveries', label: 'Deliveries', icon: 'solar:delivery-broken', badge: deliveries.length }] : []),
              ...(canInvoice.view && doc.order_type !== 'INTERNAL_PROJECT' ? [{ eventKey: 'invoices', label: 'Invoices', icon: 'solar:bill-list-broken', badge: invoices.length }] : []),
              ...(doc.order_type === 'BLANKET' ? [{ eventKey: 'calloffs', label: 'Call-offs', icon: 'solar:cart-plus-broken', badge: doc.call_offs.length }] : []),
            ]} />
            <CardBody className="p-3">
              {tab === 'lines' && (
                <DocumentLinesTable lines={doc.lines} extra={[
                  { key: 'wh', label: 'Warehouse', render: (l) => l.warehouse_name || '—' },
                  { key: 'delivered', label: 'Delivered', align: 'end', render: (l) => Number(l.delivered_quantity) },
                  { key: 'open', label: 'Open', align: 'end', render: (l) => Number(l.open_quantity) },
                  { key: 'make', label: 'Production', render: makeCell },
                ]} />
              )}
              {tab === 'stock' && (
                <Table bordered size="sm" className="fs-13 mb-0">
                  <thead className="table-light"><tr><th>Item</th><th>Warehouse</th><th className="text-end">Needed (base)</th><th className="text-end">Reserved</th><th className="text-end">Available to promise</th><th className="text-end">Shortage</th></tr></thead>
                  <tbody>{availability.map((a) => (
                    <tr key={a.line}><td>{a.item}{a.fulfilment === 'MAKE_TO_ORDER' ? ' (make to order)' : ''}</td><td>{a.warehouse || '—'}</td>
                      <td className="text-end font-monospace">{Number(a.base_quantity_needed)}</td><td className="text-end font-monospace">{Number(a.reserved_quantity)}</td>
                      <td className="text-end font-monospace">{a.available_to_promise === null ? '—' : Number(a.available_to_promise)}</td>
                      <td className={`text-end font-monospace ${Number(a.shortage) > 0 ? 'text-danger fw-semibold' : ''}`}>{Number(a.shortage)}</td></tr>
                  ))}</tbody>
                </Table>
              )}
              {tab === 'advances' && (doc.advances.length === 0 ? <div className="text-muted fs-13">No advances linked.</div> : (
                <Table bordered size="sm" className="fs-13 mb-0">
                  <thead className="table-light"><tr><th>Receipt</th><th>Date</th><th className="text-end">Receipt Amount</th><th className="text-end">Linked</th><th className="text-end">Adjusted</th><th /></tr></thead>
                  <tbody>{doc.advances.map((a) => (
                    <tr key={a.id}><td className="font-monospace">{a.receipt_no}</td><td>{a.receipt_date}</td><td className="text-end font-monospace">{money(a.receipt_amount)}</td>
                      <td className="text-end font-monospace">{money(a.amount)}</td><td className="text-end font-monospace">{money(a.adjusted_amount)}</td>
                      <td className="text-center">{Number(a.adjusted_amount) === 0 && can.update && (
                        <AppButton size="sm" variant="link" className="text-danger p-0" onClick={async () => {
                          try { await salesOrderApi.action(id, 'unlink-advance', { link: a.id }); showToast('Advance unlinked', 'success'); load() } catch (err) { showToast(err.message, 'danger') }
                        }}>Unlink</AppButton>)}</td></tr>
                  ))}</tbody>
                </Table>
              ))}
              {tab === 'deliveries' && (deliveries.length === 0 ? <div className="text-muted fs-13">No deliveries yet.</div> : (
                <Table size="sm" className="fs-13 mb-0"><tbody>{deliveries.map((d) => (
                  <tr key={d.id} className="cursor-pointer" onClick={() => goTo(`/sales-management/deliveries/${d.id}`)}>
                    <td className="font-monospace">{d.delivery_no}</td><td>{d.delivery_date}</td><td>{d.vehicle_no || '—'}</td>
                    <td className="text-end font-monospace">{money(d.cogs_amount)}</td>
                    <td className="text-end"><StatusBadge value={d.status} status_display={labelOf(DELIVERY_STATUSES, d.status)} /></td></tr>
                ))}</tbody></Table>
              ))}
              {tab === 'invoices' && (invoices.length === 0 ? <div className="text-muted fs-13">No invoices yet.</div> : (
                <Table size="sm" className="fs-13 mb-0"><tbody>{invoices.map((v) => (
                  <tr key={v.id} className="cursor-pointer" onClick={() => goTo(`/sales-management/sales-invoices/${v.id}`)}>
                    <td className="font-monospace">{v.invoice_no}</td><td>{v.document_date}</td>
                    <td className="text-end font-monospace">{money(v.grand_total)}</td><td className="text-end font-monospace">open {money(v.open_amount)}</td>
                    <td className="text-end"><StatusBadge value={v.status} status_display={labelOf(INVOICE_STATUSES, v.status)} /></td></tr>
                ))}</tbody></Table>
              ))}
              {tab === 'calloffs' && (
                <Table size="sm" className="fs-13 mb-0"><tbody>{doc.call_offs.map((o) => (
                  <tr key={o.id} className="cursor-pointer" onClick={() => goTo(`/sales-management/sales-orders/${o.id}`)}>
                    <td className="font-monospace">{o.order_no}</td><td className="text-end font-monospace">{money(o.grand_total)}</td>
                    <td className="text-end"><StatusBadge value={o.status} status_display={labelOf(ORDER_STATUSES, o.status)} /></td></tr>
                ))}</tbody></Table>
              )}
            </CardBody>
          </Card>
        </Col>
      </Row>

      <SalesOrderModal show={editModal.open} onHide={editModal.hide} companyId={company || doc.company} orderId={doc.id}
        initialType={doc.order_type} amend={amendable} onSaved={() => { editModal.hide(); load() }} />
      <LinkAdvanceModal show={advanceModal.open} onHide={advanceModal.hide} orderId={doc.id} onDone={() => { advanceModal.hide(); load() }} />
      <ProformaModal show={proformaModal.open} onHide={proformaModal.hide} orderId={doc.id} />
      <PickLinesModal show={callOffModal.open} onHide={callOffModal.hide} title={`Call-off from ${doc.order_no}`} submitLabel="Create Call-off"
        warehouses={warehouses}
        lines={doc.lines.map((l) => ({ id: l.id, item_name: l.item_name, uom_symbol: l.uom_symbol, left: l.call_off_remaining }))}
        onSubmit={async ({ lines, warehouse }) => {
          try {
            const res = await salesOrderApi.action(id, 'call-off', { lines, warehouse })
            showToast(res?.message || 'Call-off created', 'success')
            callOffModal.hide()
            goTo(`/sales-management/sales-orders/${res.data.id}`)
          } catch (err) { showToast(err.message || 'Could not create a call-off', 'danger') }
        }} />
      {/* Opened once the lines are in: the modal reads its rows when it is shown. */}
      <PickLinesModal show={deliveryModal.open && deliverable !== null} onHide={deliveryModal.hide} title={`Delivery against ${doc.order_no}`} submitLabel="Create Draft Delivery"
        warehouses={warehouses} emptyText="Nothing is left to deliver."
        lines={(deliverable || []).map((l) => ({ id: l.id, item_name: l.item_name, uom_symbol: l.uom_symbol, left: l.left }))}
        onSubmit={async ({ lines, warehouse }) => {
          try {
            const res = await deliveryApi.fromOrder({ sales_order: id, lines, warehouse })
            showToast(res?.message || 'Delivery created', 'success')
            deliveryModal.hide()
            goTo(`/sales-management/deliveries/${res.data.id}`)
          } catch (err) { showToast(err.message || 'Could not create the delivery', 'danger') }
        }} />
      <NewInvoiceModal show={invoiceModal.open} onHide={invoiceModal.hide} companyId={company || doc.company} initialOrder={doc.id}
        onCreated={(invoice) => { invoiceModal.hide(); goTo(`/sales-management/sales-invoices/${invoice.id}`) }} />
      <ReasonModal show={Boolean(reason)} onHide={() => setReason(null)} title={reason ? REASONS[reason].title : ''}
        submitLabel={reason ? REASONS[reason].label : ''} variant={reason ? REASONS[reason].variant : 'primary'} message={reason ? REASONS[reason].message : ''}
        onSubmit={async ({ reason: text }) => {
          try {
            const res = await salesOrderApi.action(id, REASONS[reason].path, { reason: text })
            showToast(res?.message || 'Done', 'success')
            setReason(null)
            load()
          } catch (err) { showToast(err.message || 'Action failed', 'danger') }
        }} />
      <ActionConfirmModal show={Boolean(confirm)} onHide={() => setConfirm(null)} onConfirm={run} actionName={confirm ? CONFIRM[confirm].label : ''}
        variant={confirm ? CONFIRM[confirm].variant : 'primary'} icon={confirm ? CONFIRM[confirm].icon : undefined}
        message={confirm ? CONFIRM[confirm].message : ''} itemName={doc.order_no} submitting={busy} />
      <OrderModal show={Boolean(mtoLine)} onHide={() => setMtoLine(null)} companyId={company || doc.company} salesOrderLine={mtoLine}
        onSaved={(order) => { setMtoLine(null); if (order?.id) router.push(`/production-management/production-orders/${order.id}?company=${company || doc.company}`) }} />
    </PageAccessGuard>
  )
}

export default SalesOrderDetailPage
