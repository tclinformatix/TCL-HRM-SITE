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
import { ReasonModal } from '@/components/sales/DocumentParts'
import NewReturnModal from '@/components/sales/NewReturnModal'
import { deliveryApi, salesInvoiceApi } from '@/components/sales/salesApi'
import { DELIVERY_INVOICE_STATUSES, labelOf, money } from '@/components/sales/salesHelpers'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'

const ACTIONS = ['view', 'update', 'dispatch', 'reverse', 'cancel', 'override-credit', 'audit-view']
const REASONS = {
  reverse: { title: 'Reverse Delivery', label: 'Reverse', path: 'reverse', message: 'The goods go back into stock at the cost they left at, the cost-of-sales voucher is undone and the order is re-opened. Not possible once invoiced.' },
  cancel: { title: 'Cancel Delivery', label: 'Cancel Delivery', path: 'cancel', message: 'Nothing has moved yet; the quantities go back to the order.' },
}

/** Vehicle, driver and ticket while the delivery is still a draft. */
const EditDeliveryModal = ({ show, onHide, doc, onSaved }) => {
  const [form, setForm] = useState({})
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!show || !doc) return
    setForm({
      delivery_date: doc.delivery_date,
      vehicle_no: doc.vehicle_no || '',
      driver_name: doc.driver_name || '',
      driver_phone: doc.driver_phone || '',
      ticket_no: doc.ticket_no || '',
      notes: doc.notes || '',
      lines: doc.lines.map((l) => ({ line: l.sales_order_line, name: l.item_name, uom: l.uom_symbol, quantity: String(Number(l.quantity)) })),
    })
  }, [show, doc])
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const submit = async () => {
    setBusy(true)
    try {
      await deliveryApi.update(doc.id, { ...form, lines: form.lines.map(({ line, quantity }) => ({ line, quantity })) })
      showToast('Delivery updated', 'success')
      onSaved()
    } catch (err) {
      showToast(err.message || 'Could not save', 'danger')
    } finally {
      setBusy(false)
    }
  }
  return (
    <AppModal show={show} onHide={onHide} title="Edit Delivery" size="lg" onSubmit={submit} submitLabel="Save" submitting={busy}>
      <Row className="g-2 mb-3">
        {[['delivery_date', 'Date', 'date'], ['vehicle_no', 'Vehicle No.'], ['ticket_no', 'Ticket No.'], ['driver_name', 'Driver'], ['driver_phone', 'Driver Phone']].map(([key, label, type]) => (
          <Col md={4} key={key}>
            <Form.Label className="fs-12 fw-semibold">{label}</Form.Label>
            <Form.Control size="sm" type={type || 'text'} value={form[key] || ''} onChange={set(key)} />
          </Col>
        ))}
        <Col md={12}>
          <Form.Label className="fs-12 fw-semibold">Notes</Form.Label>
          <Form.Control size="sm" as="textarea" rows={2} value={form.notes || ''} onChange={set('notes')} />
        </Col>
      </Row>
      <Table bordered size="sm" className="fs-13 align-middle">
        <thead className="table-light"><tr><th>Item</th><th style={{ width: 160 }}>Quantity</th></tr></thead>
        <tbody>{(form.lines || []).map((l, i) => (
          <tr key={l.line}><td>{l.name}</td><td>
            <Form.Control size="sm" type="number" min="0" step="0.001" value={l.quantity}
              onChange={(e) => setForm((f) => ({ ...f, lines: f.lines.map((r, j) => (j === i ? { ...r, quantity: e.target.value } : r)) }))} />
          </td></tr>
        ))}</tbody>
      </Table>
    </AppModal>
  )
}

const MarkDeliveredModal = ({ show, onHide, id, onDone }) => {
  const [form, setForm] = useState({ received_by: '', arrived_at: '', notes: '' })
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (show) setForm({ received_by: '', arrived_at: '', notes: '' }) }, [show])
  const submit = async () => {
    if (!form.received_by.trim()) return showToast('Who received the goods?', 'warning')
    setBusy(true)
    try {
      await deliveryApi.action(id, 'mark-delivered', { ...form, arrived_at: form.arrived_at || null })
      showToast('Marked as delivered', 'success')
      onDone()
    } catch (err) {
      showToast(err.message || 'Could not mark delivered', 'danger')
    } finally {
      setBusy(false)
    }
  }
  return (
    <AppModal show={show} onHide={onHide} title="Mark Delivered" onSubmit={submit} submitLabel="Mark Delivered" submitVariant="success" submitting={busy}>
      <Form.Group className="mb-2">
        <Form.Label className="fs-12 fw-semibold">Received By <span className="text-danger">*</span></Form.Label>
        <Form.Control value={form.received_by} onChange={(e) => setForm((f) => ({ ...f, received_by: e.target.value }))} placeholder="Name of the person who signed" />
      </Form.Group>
      <Form.Group className="mb-2">
        <Form.Label className="fs-12 fw-semibold">Arrived At</Form.Label>
        <Form.Control type="datetime-local" value={form.arrived_at} onChange={(e) => setForm((f) => ({ ...f, arrived_at: e.target.value }))} />
        <Form.Text className="fs-11 text-muted">Blank means now.</Form.Text>
      </Form.Group>
      <Form.Group>
        <Form.Label className="fs-12 fw-semibold">Notes</Form.Label>
        <Form.Control as="textarea" rows={2} value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} />
      </Form.Group>
    </AppModal>
  )
}

const UploadModal = ({ show, onHide, id, onDone }) => {
  const [files, setFiles] = useState([])
  const [description, setDescription] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (show) { setFiles([]); setDescription('') } }, [show])
  const submit = async () => {
    if (!files.length) return showToast('Choose a file.', 'warning')
    setBusy(true)
    try {
      await deliveryApi.upload(id, files, description)
      showToast('Proof of delivery uploaded', 'success')
      onDone()
    } catch (err) {
      showToast(err.message, 'danger')
    } finally {
      setBusy(false)
    }
  }
  return (
    <AppModal show={show} onHide={onHide} title="Upload Proof of Delivery" onSubmit={submit} submitLabel="Upload" submitting={busy} submitDisabled={!files.length}>
      <Form.Group className="mb-2">
        <Form.Label className="fs-12 fw-semibold">Files</Form.Label>
        <Form.Control type="file" multiple accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setFiles([...e.target.files])} />
        <Form.Text className="fs-11 text-muted">Signed challan, site photos. Up to 5 files per delivery.</Form.Text>
      </Form.Group>
      <Form.Group>
        <Form.Label className="fs-12 fw-semibold">Description</Form.Label>
        <Form.Control value={description} onChange={(e) => setDescription(e.target.value)} />
      </Form.Group>
    </AppModal>
  )
}

const printChallan = () => {
  const node = document.getElementById('challan-print')
  const win = window.open('', '_blank', 'width=900,height=1000')
  if (!node || !win) return
  const styles = [...document.querySelectorAll('link[rel="stylesheet"], style')].map((el) => el.outerHTML).join('')
  win.document.write(`<!doctype html><html><head><title>Delivery Challan</title>${styles}</head><body class="p-4">${node.outerHTML}</body></html>`)
  win.document.close()
  win.onload = () => { win.focus(); win.print() }
}

const ChallanModal = ({ show, onHide, id }) => {
  const [data, setData] = useState(null)
  useEffect(() => {
    if (!show) return
    setData(null)
    deliveryApi.get(id, 'challan').then((r) => setData(r?.data || null)).catch((err) => showToast(err.message, 'danger'))
  }, [show, id])
  return (
    <AppModal show={show} onHide={onHide} title="Delivery Challan" size="lg" submitLabel="Print" onSubmit={printChallan} loading={!data}>
      {data && (
        <div className="fs-13" id="challan-print">
          <div className="d-flex justify-content-between mb-3">
            <div><h5 className="mb-0">{data.company}</h5><div className="text-muted">DELIVERY CHALLAN / TRUCK TICKET</div></div>
            <div className="text-end"><div className="font-monospace">{data.delivery_no}</div><div>{data.date}</div><div className="text-muted">SO {data.order_no}</div></div>
          </div>
          <Row className="mb-3">
            <Col xs={6}>
              <div className="fw-semibold">{data.customer.name} ({data.customer.code})</div>
              <div className="text-muted">BIN {data.customer.bin || '—'}</div>
              {data.ship_to && <div>Site: {data.ship_to}</div>}
              {data.customer_reference && <div>Customer ref: {data.customer_reference}</div>}
            </Col>
            <Col xs={6} className="text-end">
              <div>From: {data.warehouse}</div>
              <div>Vehicle: {data.vehicle_no || '—'} · Ticket: {data.ticket_no || '—'}</div>
              <div>Driver: {data.driver_name || '—'} {data.driver_phone ? `(${data.driver_phone})` : ''}</div>
            </Col>
          </Row>
          <Table bordered size="sm">
            <thead className="table-light"><tr><th>#</th><th>Item</th><th className="text-end">Quantity</th><th>Batch / Serials</th></tr></thead>
            <tbody>{data.lines.map((l) => (
              <tr key={l.line_no}><td>{l.line_no}</td><td>{l.item} <span className="text-muted">{l.sku}</span></td>
                <td className="text-end">{Number(l.quantity)} {l.uom}</td><td>{[l.batch, ...(l.serial_numbers || [])].filter(Boolean).join(', ') || '—'}</td></tr>
            ))}</tbody>
          </Table>
          <Row className="mt-5 text-center text-muted">
            <Col>____________________<div>Dispatched by</div></Col>
            <Col>____________________<div>Driver</div></Col>
            <Col>____________________<div>Received by {data.received_by ? `(${data.received_by})` : ''}</div></Col>
          </Row>
        </div>
      )}
    </AppModal>
  )
}

const DeliveryDetailPage = () => {
  const { id } = useParams()
  const router = useRouter()
  const company = useSearchParams().get('company') || ''
  const { loading: permissionsLoading, can } = useModulePermissions('deliveries', ACTIONS)
  const { can: canInvoice } = useModulePermissions('sales-invoices', ['create'])
  const { can: canReturn } = useModulePermissions('sales-returns', ['create'])
  const [doc, setDoc] = useState(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('lines')
  const [confirm, setConfirm] = useState(false)
  const [reason, setReason] = useState(null)
  const [busy, setBusy] = useState(false)
  const editModal = useModal()
  const deliveredModal = useModal()
  const uploadModal = useModal()
  const challanModal = useModal()
  const returnModal = useModal()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await deliveryApi.detail(id)
      setDoc(res?.data || null)
    } catch (err) {
      showToast(err.message || 'Failed to load delivery', 'danger')
    } finally {
      setLoading(false)
    }
  }, [id])
  useEffect(() => { load() }, [load])

  const goTo = (path) => router.push(`${path}?company=${company}`)

  const dispatch = async () => {
    setBusy(true)
    try {
      const res = await deliveryApi.action(id, 'dispatch')
      showToast(res?.message || 'Dispatched', 'success')
      setConfirm(false)
      load()
    } catch (err) {
      showToast(err.message || 'Could not dispatch', 'danger')
    } finally {
      setBusy(false)
    }
  }

  const invoice = async () => {
    try {
      const res = await salesInvoiceApi.fromDeliveries({ deliveries: [id] })
      showToast(res?.message || 'Invoice created', 'success')
      goTo(`/sales-management/sales-invoices/${res.data.id}`)
    } catch (err) {
      showToast(err.message || 'Could not create the invoice', 'danger')
    }
  }

  if (permissionsLoading || loading) return <LoadingComponent subName="Sales Management" title="Delivery" message="Loading..." />
  if (!doc) return <div className="p-4 text-muted">Delivery not found.</div>

  const status = doc.status
  const internal = doc.order_type === 'INTERNAL_PROJECT'
  const shipped = ['DISPATCHED', 'DELIVERED'].includes(status)
  const button = (key, label, variant, icon, onClick) => (
    <AppButton key={key} variant={`soft-${variant}`} size="sm" icon={icon} onClick={onClick}><span>{label}</span></AppButton>
  )

  return (
    <PageAccessGuard featureName="deliveries" requiredAction="view">
      <PageTitle title="Delivery Details" subName="Sales Management" />
      <DetailsPageHeader
        record={{ id: doc.id, status, status_display: doc.status_display }}
        can={{ update: can.update, auditView: can.auditView }}
        modelName="Delivery"
        title={<span className="font-monospace">{doc.delivery_no}</span>}
        subTitle={`${doc.customer_name} · SO ${doc.order_no}${internal ? ' · own project supply' : ''}`}
        onBack={() => goTo('/sales-management/deliveries')}
        actions={['history']}
        canHistory={can.auditView}
        showDelete={false}
        historyFetchData={() => deliveryApi.history(id)}
        historyModelName={`Delivery: ${doc.delivery_no}`}
        extraActions={
          <>
            {status === 'DRAFT' && can.update && button('edit', 'Edit', 'warning', 'solar:pen-2-broken', editModal.show)}
            {button('challan', 'Challan', 'info', 'solar:printer-broken', challanModal.show)}
            {!['CANCELLED', 'REVERSED'].includes(status) && can.update && button('pod', 'Upload POD', 'info', 'solar:upload-broken', uploadModal.show)}
            {status === 'DRAFT' && can.cancel && button('cancel', 'Cancel', 'danger', 'solar:close-circle-broken', () => setReason('cancel'))}
            {shipped && doc.invoice_status !== 'PARTIALLY_INVOICED' && doc.invoice_status !== 'INVOICED' && can.reverse
              && button('reverse', 'Reverse', 'danger', 'solar:undo-left-round-broken', () => setReason('reverse'))}
            {shipped && !internal && doc.invoice_status !== 'INVOICED' && canReturn.create
              && button('return', 'Return Goods', 'warning', 'solar:undo-left-round-broken', returnModal.show)}
            {shipped && !internal && doc.invoice_status !== 'INVOICED' && canInvoice.create
              && button('invoice', 'Create Invoice', 'primary', 'solar:bill-list-broken', invoice)}
            {status === 'DISPATCHED' && can.dispatch && button('delivered', 'Mark Delivered', 'success', 'solar:check-read-broken', deliveredModal.show)}
            {status === 'DRAFT' && can.dispatch && button('dispatch', 'Dispatch', 'success', 'solar:delivery-broken', () => setConfirm(true))}
          </>
        }
      />

      {internal && shipped && (
        <Alert variant="info" className="fs-13">
          Supplied to our own project at cost through material issue <strong className="font-monospace">{doc.material_issue_no}</strong>.
          The transfer value of {money(doc.memo_transfer_value)} is a memo for the plant&apos;s results and is never posted;
          against the cost of {money(doc.cogs_amount)} it leaves the plant a memo margin of <strong>{money(doc.memo_margin)}</strong>.
        </Alert>
      )}

      <Row className="g-3 mb-3">
        <Col sm={6} xl={3}><KpiTile label="Cost of Goods" value={money(doc.cogs_amount)} icon="solar:box-broken" variant="primary" /></Col>
        <Col sm={6} xl={3}><KpiTile label={internal ? 'Transfer Value (memo)' : 'Billing'} icon="solar:bill-list-broken" variant="info"
          value={internal ? money(doc.memo_transfer_value) : (doc.invoice_status ? labelOf(DELIVERY_INVOICE_STATUSES, doc.invoice_status) : '—')}
          sub={internal && shipped ? `memo margin ${money(doc.memo_margin)}` : undefined} /></Col>
        <Col sm={6} xl={3}><KpiTile label="Voucher" value={doc.voucher_no || '—'} icon="solar:document-text-broken" variant="secondary"
          sub={doc.voucher_status ? doc.voucher_status.toLowerCase() : undefined} /></Col>
        <Col sm={6} xl={3}><KpiTile label="Proof of Delivery" value={`${doc.attachments.length} file(s)`} icon="solar:paperclip-broken" variant={doc.attachments.length ? 'success' : 'warning'} /></Col>
      </Row>

      <Row className="gy-3">
        <Col xs={12}>
          <DetailsCard title="Delivery">
            <DetailsField label="Customer" value={`${doc.customer_name} (${doc.customer_code})`} xl={4} lg={6} />
            <DetailsField label="Sales Order" value={doc.order_no} xl={4} lg={6} />
            <IntercompanyLinkField summary={doc.intercompany} xl={4} lg={6} />
            <DetailsField label="Date" value={doc.delivery_date} xl={4} lg={4} />
            <DetailsField label="From Warehouse" value={doc.warehouse_name} xl={4} lg={4} />
            <DetailsField label="Site" value={doc.ship_to_label} xl={4} lg={4} />
            <DetailsField label="Vehicle" value={doc.vehicle_no} xl={4} lg={4} />
            <DetailsField label="Driver" value={[doc.driver_name, doc.driver_phone].filter(Boolean).join(' · ')} xl={4} lg={4} />
            <DetailsField label="Ticket No." value={doc.ticket_no} xl={4} lg={4} />
            <DetailsField label="Dispatched" value={doc.dispatched_at ? `${new Date(doc.dispatched_at).toLocaleString()} · ${doc.dispatched_by_name || ''}` : ''} xl={4} lg={4} />
            <DetailsField label="Arrived" value={doc.arrived_at ? new Date(doc.arrived_at).toLocaleString() : ''} xl={4} lg={4} />
            <DetailsField label="Received By" value={doc.received_by} xl={4} lg={4} />
            {[['POD Notes', doc.pod_notes], ['Notes', doc.notes], ['Reversal Reason', doc.reverse_reason], ['Cancel Reason', doc.cancel_reason]]
              .filter(([, v]) => v).map(([label, v]) => <DetailsField key={label} label={label} value={v} xl={12} lg={12} />)}
          </DetailsCard>
        </Col>
        <Col xs={12}>
          <Card className="border-0 shadow-sm">
            <CardTabs activeKey={tab} onSelect={setTab} tabs={[
              { eventKey: 'lines', label: 'Lines', icon: 'solar:list-check-broken', badge: doc.lines.length },
              { eventKey: 'files', label: 'Proof of Delivery', icon: 'solar:paperclip-broken', badge: doc.attachments.length },
            ]} />
            <CardBody className="p-3">
              {tab === 'lines' && (
                <Table bordered hover size="sm" className="align-middle fs-13 mb-0">
                  <thead className="table-light"><tr><th>#</th><th>Item</th><th className="text-end">Ordered</th><th className="text-end">This Delivery</th>
                    <th>Batch / Serials</th><th className="text-end">Unit Cost</th><th className="text-end">Cost</th><th className="text-end">Invoiced</th></tr></thead>
                  <tbody>{doc.lines.map((l) => (
                    <tr key={l.id}>
                      <td>{l.line_no}</td><td><div className="fw-semibold">{l.item_name}</div><div className="text-muted fs-11">{l.item_sku}</div></td>
                      <td className="text-end font-monospace">{Number(l.ordered_quantity)} {l.uom_symbol}</td>
                      <td className="text-end font-monospace fw-semibold">{Number(l.quantity)} {l.uom_symbol}</td>
                      <td>{[l.batch_number, ...(l.serial_numbers || [])].filter(Boolean).join(', ') || '—'}</td>
                      <td className="text-end font-monospace">{money(l.unit_cost)}</td>
                      <td className="text-end font-monospace">{money(l.total_cost)}</td>
                      <td className="text-end font-monospace">{internal ? '—' : Number(l.invoiced_quantity)}</td>
                    </tr>
                  ))}</tbody>
                </Table>
              )}
              {tab === 'files' && (doc.attachments.length === 0 ? <div className="text-muted fs-13">No files yet.</div> : (
                <Table size="sm" className="fs-13 mb-0">
                  <tbody>{doc.attachments.map((a) => (
                    <tr key={a.id}>
                      <td><AppButton variant="link" size="sm" className="p-0" onClick={() => deliveryApi.download(id, a.id, a.original_name).catch((e) => showToast(e.message, 'danger'))}>{a.original_name}</AppButton>
                        <div className="text-muted fs-11">{a.description}</div></td>
                      <td className="text-muted">{a.uploaded_by_name} · {new Date(a.uploaded_at).toLocaleString()}</td>
                      <td className="text-end">{can.update && (
                        <AppButton size="sm" variant="link" className="text-danger p-0" onClick={async () => {
                          try { await deliveryApi.action(id, 'remove-attachment', { attachment: a.id }); showToast('File removed', 'success'); load() } catch (err) { showToast(err.message, 'danger') }
                        }}>Remove</AppButton>)}</td>
                    </tr>
                  ))}</tbody>
                </Table>
              ))}
            </CardBody>
          </Card>
        </Col>
      </Row>

      <EditDeliveryModal show={editModal.open} onHide={editModal.hide} doc={doc} onSaved={() => { editModal.hide(); load() }} />
      <MarkDeliveredModal show={deliveredModal.open} onHide={deliveredModal.hide} id={id} onDone={() => { deliveredModal.hide(); load() }} />
      <UploadModal show={uploadModal.open} onHide={uploadModal.hide} id={id} onDone={() => { uploadModal.hide(); load() }} />
      <ChallanModal show={challanModal.open} onHide={challanModal.hide} id={id} />
      <NewReturnModal show={returnModal.open} onHide={returnModal.hide} companyId={company || doc.company} deliveryId={id}
        onCreated={(r) => { returnModal.hide(); if (r?.id) goTo(`/sales-management/sales-returns/${r.id}`) }} />
      <ReasonModal show={Boolean(reason)} onHide={() => setReason(null)} title={reason ? REASONS[reason].title : ''}
        submitLabel={reason ? REASONS[reason].label : ''} variant="danger" message={reason ? REASONS[reason].message : ''}
        reasonRequired={reason === 'reverse'}
        onSubmit={async ({ reason: text }) => {
          try {
            const res = await deliveryApi.action(id, REASONS[reason].path, { reason: text })
            showToast(res?.message || 'Done', 'success')
            setReason(null)
            load()
          } catch (err) { showToast(err.message || 'Action failed', 'danger') }
        }} />
      <ActionConfirmModal show={confirm} onHide={() => setConfirm(false)} onConfirm={dispatch} actionName="Dispatch"
        variant="success" icon="solar:delivery-broken" itemName={doc.delivery_no} submitting={busy}
        message={internal ? 'Issue these goods to the project at cost (material issue)?' : 'Take these goods out of stock and send the cost-of-sales voucher to Finance?'} />
    </PageAccessGuard>
  )
}

export default DeliveryDetailPage
