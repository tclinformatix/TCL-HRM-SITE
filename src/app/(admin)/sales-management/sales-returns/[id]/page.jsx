'use client'

import { useCallback, useEffect, useState } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { Alert, Card, CardBody, Col, Row, Table } from 'react-bootstrap'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import StatusBadge from '@/components/ui/StatusBadge'
import AppButton from '@/components/ui/AppButton'
import KpiTile from '@/components/ui/KpiTile'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard'
import { ReasonModal } from '@/components/sales/DocumentParts'
import { salesReturnApi } from '@/components/sales/salesApi'
import IntercompanyLinkField from '@/components/sales/IntercompanyLinkField'
import { NOTE_STATUSES, RETURN_STATUSES, labelOf, money } from '@/components/sales/salesHelpers'
import useModulePermissions from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'

const ACTIONS = ['view', 'delete', 'approve', 'reverse', 'cancel', 'audit-view']
const REASONS = {
  reverse: { title: 'Reverse Return', label: 'Reverse', required: true, message: 'The goods leave stock again at the same cost and the cost-of-sales voucher is undone. A draft credit note is cancelled; a posted one must be reversed first.' },
  cancel: { title: 'Cancel Return', label: 'Cancel Return', required: false, message: 'The draft is dropped; nothing has moved yet.' },
}

const SalesReturnDetailPage = () => {
  const { id } = useParams()
  const router = useRouter()
  const company = useSearchParams().get('company') || ''
  const { loading: permissionsLoading, can } = useModulePermissions('sales-returns', ACTIONS)
  const [doc, setDoc] = useState(null)
  const [loading, setLoading] = useState(true)
  const [confirm, setConfirm] = useState(null)
  const [reason, setReason] = useState(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await salesReturnApi.detail(id)
      setDoc(res?.data || null)
    } catch (err) {
      showToast(err.message || 'Failed to load the return', 'danger')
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
        await salesReturnApi.remove(id)
        showToast('Return deleted', 'success')
        return goTo('/sales-management/sales-returns')
      }
      const res = await salesReturnApi.action(id, 'receive')
      showToast(res?.message || 'Received', 'success')
      setConfirm(null)
      load()
    } catch (err) {
      showToast(err.message || 'Action failed', 'danger')
    } finally {
      setBusy(false)
    }
  }

  if (permissionsLoading || loading) return <LoadingComponent subName="Sales Management" title="Sales Return" message="Loading..." />
  if (!doc) return <div className="p-4 text-muted">Return not found.</div>

  const status = doc.status
  const button = (key, label, variant, icon, onClick) => (
    <AppButton key={key} variant={`soft-${variant}`} size="sm" icon={icon} onClick={onClick}><span>{label}</span></AppButton>
  )
  const note = doc.credit_note

  return (
    <PageAccessGuard featureName="sales-returns" requiredAction="view">
      <PageTitle title="Sales Return Details" subName="Sales Management" />
      <DetailsPageHeader
        record={{ id: doc.id, status, status_display: labelOf(RETURN_STATUSES, status) }}
        can={{ auditView: can.auditView }}
        modelName="Sales Return"
        title={<span className="font-monospace">{doc.return_no}</span>}
        subTitle={`${doc.customer_name} · from ${doc.delivery_no}`}
        onBack={() => goTo('/sales-management/sales-returns')}
        actions={['history']}
        canHistory={can.auditView}
        showDelete={false}
        historyFetchData={() => salesReturnApi.history(id)}
        historyModelName={`Sales Return: ${doc.return_no}`}
        extraActions={
          <>
            {status === 'DRAFT' && can.delete && button('delete', 'Delete', 'danger', 'solar:trash-bin-trash-broken', () => setConfirm('delete'))}
            {status === 'DRAFT' && can.cancel && button('cancel', 'Cancel', 'danger', 'solar:close-circle-broken', () => setReason('cancel'))}
            {status === 'RECEIVED' && can.reverse && button('reverse', 'Reverse', 'danger', 'solar:undo-left-round-broken', () => setReason('reverse'))}
            {note && button('note', 'Open Credit Note', 'primary', 'solar:card-recive-broken', () => goTo(`/sales-management/credit-notes/${note.id}`))}
            {status === 'DRAFT' && can.approve && button('receive', 'Receive Goods', 'success', 'solar:box-broken', () => setConfirm('receive'))}
          </>
        }
      />

      {note && note.status === 'DRAFT' && (
        <Alert variant="warning" className="fs-13">Credit note {note.note_no} is a draft. Review it and submit it for approval so the customer is credited.</Alert>
      )}

      <Row className="g-3 mb-3">
        <Col sm={6} xl={3}><KpiTile label="Lines" value={doc.lines.length} icon="solar:list-check-broken" variant="primary" /></Col>
        <Col sm={6} xl={3}><KpiTile label="Cost Back Into Stock" value={money(doc.total_cost)} icon="solar:box-broken" variant="success" /></Col>
        <Col sm={6} xl={3}><KpiTile label="Credit Note" value={note ? note.note_no : (doc.invoice_no ? '—' : 'Not billed')} icon="solar:card-recive-broken"
          variant="info" sub={note ? `${labelOf(NOTE_STATUSES, note.status)} · ${money(note.grand_total)}` : undefined} /></Col>
        <Col sm={6} xl={3}><KpiTile label="Voucher" value={doc.voucher_no || '—'} icon="solar:document-text-broken" variant="secondary"
          sub={doc.voucher_status ? doc.voucher_status.toLowerCase() : undefined} /></Col>
      </Row>

      <Row className="gy-3">
        <Col xs={12}>
          <DetailsCard title="Return">
            <DetailsField label="Customer" value={`${doc.customer_name} (${doc.customer_code})`} xl={4} lg={4} />
            <DetailsField label="Delivery" value={(
              <a href="#" className="font-monospace" onClick={(e) => { e.preventDefault(); goTo(`/sales-management/deliveries/${doc.delivery}`) }}>{doc.delivery_no}</a>
            )} xl={4} lg={4} />
            <DetailsField label="Invoice" value={doc.invoice_no ? (
              <a href="#" className="font-monospace" onClick={(e) => { e.preventDefault(); goTo(`/sales-management/sales-invoices/${doc.invoice}`) }}>{doc.invoice_no}</a>
            ) : 'Not billed — the goods simply stop being billable'} xl={4} lg={4} />
            <DetailsField label="Return Date" value={doc.return_date} xl={4} lg={4} />
            <DetailsField label="Warehouse" value={doc.warehouse_name} xl={4} lg={4} />
            <DetailsField label="Received By" value={doc.received_by_name ? `${doc.received_by_name} · ${new Date(doc.received_at).toLocaleString()}` : '—'} xl={4} lg={4} />
            <IntercompanyLinkField summary={doc.intercompany} xl={4} lg={4} />
            {[['Reason', doc.reason], ['Notes', doc.notes], ['Reversal Reason', doc.reverse_reason], ['Cancel Reason', doc.cancel_reason]]
              .filter(([, v]) => v).map(([label, v]) => <DetailsField key={label} label={label} value={v} xl={12} lg={12} />)}
          </DetailsCard>
        </Col>
        <Col xs={12}>
          <Card className="border-0 shadow-sm">
            <CardBody className="p-3">
              <Table bordered size="sm" className="fs-13 align-middle mb-0">
                <thead className="table-light"><tr><th>#</th><th>Item</th><th className="text-end">Delivered</th><th className="text-end">Returned</th>
                  <th>Condition</th><th>Batch</th><th className="text-end">Unit Cost</th><th className="text-end">Cost</th></tr></thead>
                <tbody>{doc.lines.map((l) => (
                  <tr key={l.id}><td>{l.line_no}</td><td><div className="fw-semibold">{l.item_name}</div><div className="text-muted fs-11">{l.item_sku}</div></td>
                    <td className="text-end font-monospace">{Number(l.delivered_quantity)}</td><td className="text-end font-monospace">{Number(l.quantity)} {l.uom_symbol}</td>
                    <td><StatusBadge value={l.condition === 'GOOD' ? 'available' : 'quarantine'} status_display={l.condition === 'GOOD' ? 'Good' : 'Damaged'} /></td>
                    <td>{l.batch_number || '—'}</td><td className="text-end font-monospace">{money(l.unit_cost)}</td>
                    <td className="text-end font-monospace fw-semibold">{money(l.total_cost)}</td></tr>
                ))}</tbody>
              </Table>
            </CardBody>
          </Card>
        </Col>
      </Row>

      <ReasonModal show={Boolean(reason)} onHide={() => setReason(null)} title={reason ? REASONS[reason].title : ''}
        submitLabel={reason ? REASONS[reason].label : ''} variant="danger" message={reason ? REASONS[reason].message : ''}
        reasonRequired={reason ? REASONS[reason].required : true}
        onSubmit={async ({ reason: text }) => {
          try {
            const res = await salesReturnApi.action(id, reason, { reason: text })
            showToast(res?.message || 'Done', 'success')
            setReason(null)
            load()
          } catch (err) { showToast(err.message || 'Action failed', 'danger') }
        }} />
      <ActionConfirmModal show={Boolean(confirm)} onHide={() => setConfirm(null)} onConfirm={run}
        actionName={confirm === 'delete' ? 'Delete' : 'Receive Goods'} variant={confirm === 'delete' ? 'danger' : 'success'}
        icon={confirm === 'delete' ? 'solar:trash-bin-trash-broken' : 'solar:box-broken'} itemName={doc.return_no} submitting={busy}
        message={confirm === 'delete' ? 'Delete this draft return?'
          : `Put the goods back into ${doc.warehouse_name} at the cost they left at and send the cost-of-sales reversal to Finance?${doc.invoice_no ? ' A draft credit note is raised for the billed goods.' : ''}`} />
    </PageAccessGuard>
  )
}

export default SalesReturnDetailPage
