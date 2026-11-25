'use client'

import { useCallback, useEffect, useState } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { Alert, Card, CardBody, Col, Row, Table } from 'react-bootstrap'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import AppButton from '@/components/ui/AppButton'
import CardTabs from '@/components/ui/CardTabs'
import KpiTile from '@/components/ui/KpiTile'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'
import { DocumentLinesTable, ReasonModal } from './DocumentParts'
import { NoteModal } from './NoteModals'
import { SalesTotals } from './SalesLinesEditor'
import IntercompanyLinkField from './IntercompanyLinkField'
import { creditNoteApi, debitNoteApi } from './salesApi'
import { CREDIT_NOTE_REASONS, DEBIT_NOTE_REASONS, NOTE_STATUSES, PDF_SOURCES, labelOf, money } from './salesHelpers'
import { pdfButton } from './PdfButton'

// 'export' exists on credit-notes only (the credit note PDF); debit notes have no print yet.
const ACTIONS = ['view', 'update', 'delete', 'submit', 'reverse', 'cancel', 'audit-view', 'export']
const EDITABLE = ['DRAFT', 'REJECTED']

const KINDS = {
  credit: {
    api: creditNoteApi, feature: 'credit-notes', label: 'Credit Note', model: 'creditnote', reasons: CREDIT_NOTE_REASONS,
    base: '/sales-management/credit-notes', icon: 'solar:card-recive-broken',
    submitMessage: 'Send this credit note to its approvers? On approval it reduces what the customer owes and is set against its invoice.',
    reverseMessage: 'The credit note voucher is undone and anything it settled is open again.',
  },
  debit: {
    api: debitNoteApi, feature: 'debit-notes', label: 'Debit Note', model: 'debitnote', reasons: DEBIT_NOTE_REASONS,
    base: '/sales-management/debit-notes', icon: 'solar:card-send-broken',
    submitMessage: 'Send this debit note to its approvers? On approval it is added to what the customer owes.',
    reverseMessage: 'The debit note voucher is undone. Unallocate any receipts set against it first.',
  },
}

/** Detail page of a credit or debit note (`kind`), the same shape as the invoice detail. */
const NoteDetail = ({ kind }) => {
  const k = KINDS[kind]
  const { id } = useParams()
  const router = useRouter()
  const company = useSearchParams().get('company') || ''
  const { loading: permissionsLoading, can } = useModulePermissions(k.feature, ACTIONS)
  const [doc, setDoc] = useState(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('lines')
  const [confirm, setConfirm] = useState(null)
  const [reason, setReason] = useState(null)
  const [busy, setBusy] = useState(false)
  const editModal = useModal()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await k.api.detail(id)
      setDoc(res?.data || null)
    } catch (err) {
      showToast(err.message || `Failed to load the ${k.label.toLowerCase()}`, 'danger')
    } finally {
      setLoading(false)
    }
  }, [id, k])
  useEffect(() => { load() }, [load])

  const goTo = (path) => router.push(`${path}?company=${company}`)

  const run = async () => {
    setBusy(true)
    try {
      if (confirm === 'delete') {
        await k.api.remove(id)
        showToast(`${k.label} deleted`, 'success')
        return goTo(k.base)
      }
      const res = await k.api.submit(id)
      showToast(res?.message || 'Submitted', 'success')
      setConfirm(null)
      load()
    } catch (err) {
      showToast(err.message || 'Action failed', 'danger')
    } finally {
      setBusy(false)
    }
  }

  if (permissionsLoading || loading) return <LoadingComponent subName="Sales Management" title={k.label} message="Loading..." />
  if (!doc) return <div className="p-4 text-muted">{k.label} not found.</div>

  const status = doc.status
  const editable = EDITABLE.includes(status)
  const posted = status === 'POSTED'
  const button = (key, label, variant, icon, onClick) => (
    <AppButton key={key} variant={`soft-${variant}`} size="sm" icon={icon} onClick={onClick}><span>{label}</span></AppButton>
  )
  const applied = kind === 'credit' ? doc.applications : doc.settlements
  const canReverse = posted && can.reverse && (kind === 'credit' || Number(doc.settled_amount) === 0)

  return (
    <PageAccessGuard featureName={k.feature} requiredAction="view">
      <PageTitle title={`${k.label} Details`} subName="Sales Management" />
      <DetailsPageHeader
        record={{ id: doc.id, status, status_display: labelOf(NOTE_STATUSES, status) }}
        can={{ update: can.update, auditView: can.auditView }}
        modelName={k.label}
        title={<span className="font-monospace">{doc.note_no}</span>}
        subTitle={`${labelOf(k.reasons, doc.reason)} · ${doc.customer_name}`}
        onBack={() => goTo(k.base)}
        actions={['history']}
        canHistory={can.auditView}
        showDelete={false}
        historyFetchData={() => k.api.history(id)}
        historyModelName={`${k.label}: ${doc.note_no}`}
        signatory_details={doc.signatory_details ?? {}}
        signatory_history={doc.signatory_history ?? {}}
        signatoryModelName={k.model}
        signatoryObjectId={doc.id}
        signatoryStatus={status}
        onSignatorySuccess={load}
        extraActions={
          <>
            {kind === 'credit' && can.export && pdfButton({ key: 'pdf', source: PDF_SOURCES.creditNote, id: doc.id })}
            {editable && can.update && !doc.sales_return && button('edit', 'Edit', 'warning', 'solar:pen-2-broken', editModal.show)}
            {status === 'DRAFT' && can.delete && !doc.sales_return && button('delete', 'Delete', 'danger', 'solar:trash-bin-trash-broken', () => setConfirm('delete'))}
            {editable && can.cancel && button('cancel', 'Cancel', 'danger', 'solar:close-circle-broken', () => setReason('cancel'))}
            {canReverse && button('reverse', 'Reverse', 'danger', 'solar:undo-left-round-broken', () => setReason('reverse'))}
            {posted && (kind === 'credit' ? Number(doc.unapplied_amount) > 0 : Number(doc.open_amount) > 0) && button(
              'collect', kind === 'credit' ? 'Apply' : 'Collect', 'primary', 'solar:wallet-money-broken',
              () => router.push(`/sales-management/collections?company=${company || doc.company}&customer=${doc.customer}`))}
            {editable && can.submit && button('submit', 'Submit for Approval', 'success', 'solar:check-circle-broken', () => setConfirm('submit'))}
          </>
        }
      />

      {status === 'REJECTED' && doc.rejection_reason && <Alert variant="danger" className="fs-13"><strong>Rejected:</strong> {doc.rejection_reason}</Alert>}

      <Row className="g-3 mb-3">
        <Col sm={6} xl={3}><KpiTile label="Total" value={money(doc.grand_total)} icon={k.icon} variant="primary" /></Col>
        {kind === 'credit' ? (
          <>
            <Col sm={6} xl={3}><KpiTile label="Applied" value={money(doc.applied_amount)} icon="solar:wallet-money-broken" variant="success" /></Col>
            <Col sm={6} xl={3}><KpiTile label="Unapplied" value={money(doc.unapplied_amount)} icon="solar:hourglass-broken" variant="warning" sub="usable in Collections" /></Col>
          </>
        ) : (
          <>
            <Col sm={6} xl={3}><KpiTile label="Settled" value={money(doc.settled_amount)} icon="solar:wallet-money-broken" variant="success" /></Col>
            <Col sm={6} xl={3}><KpiTile label="Open" value={money(doc.open_amount)} icon="solar:hourglass-broken" variant="warning" sub={doc.due_date ? `due ${doc.due_date}` : undefined} /></Col>
          </>
        )}
        <Col sm={6} xl={3}><KpiTile label="Voucher" value={doc.voucher_no || '—'} icon="solar:document-text-broken" variant="secondary"
          sub={doc.voucher_status ? doc.voucher_status.toLowerCase() : undefined} /></Col>
      </Row>

      <Row className="gy-3">
        <Col lg={8}>
          <DetailsCard title={k.label} className="h-100">
            <DetailsField label="Customer" value={`${doc.customer_name} (${doc.customer_code})`} xl={6} lg={6} />
            <DetailsField label="Reason" value={labelOf(k.reasons, doc.reason)} xl={6} lg={6} />
            <DetailsField label="Date" value={doc.document_date} xl={4} lg={4} />
            <DetailsField label="Invoice" value={doc.invoice_no ? (
              <a href="#" onClick={(e) => { e.preventDefault(); goTo(`/sales-management/sales-invoices/${doc.invoice}`) }} className="font-monospace">{doc.invoice_no}</a>
            ) : 'Free-standing'} xl={4} lg={4} />
            {doc.return_no && <DetailsField label="Sales Return" value={(
              <a href="#" onClick={(e) => { e.preventDefault(); goTo(`/sales-management/sales-returns/${doc.sales_return}`) }} className="font-monospace">{doc.return_no}</a>
            )} xl={4} lg={4} />}
            <DetailsField label="Reference" value={doc.customer_reference} xl={4} lg={4} />
            <IntercompanyLinkField summary={doc.intercompany} xl={4} lg={4} />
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
              { eventKey: 'applied', label: kind === 'credit' ? 'Applied To' : 'Settlements', icon: 'solar:wallet-money-broken',
                badge: applied.filter((s) => s.status === 'ACTIVE').length },
            ]} />
            <CardBody className="p-3">
              {tab === 'lines' && <DocumentLinesTable lines={doc.lines} />}
              {tab === 'applied' && (applied.length === 0 ? <div className="text-muted fs-13">Nothing set against yet.</div> : (
                <Table bordered size="sm" className="fs-13 mb-0">
                  <thead className="table-light"><tr><th>Date</th><th>{kind === 'credit' ? 'Item' : 'From'}</th><th>Reference</th>
                    <th className="text-end">Amount</th><th>Voucher</th><th>Status</th></tr></thead>
                  <tbody>{applied.map((s) => (
                    <tr key={s.id} className={s.status !== 'ACTIVE' ? 'text-muted text-decoration-line-through' : ''}>
                      <td>{s.date}</td><td>{kind === 'credit' ? s.target : s.source_display}</td><td className="font-monospace">{kind === 'credit' ? doc.note_no : s.reference}</td>
                      <td className="text-end font-monospace">{money(s.amount)}</td><td className="font-monospace">{s.voucher_no || '—'}</td>
                      <td>{s.status === 'ACTIVE' ? 'Active' : 'Undone'}</td></tr>
                  ))}</tbody>
                </Table>
              ))}
            </CardBody>
          </Card>
        </Col>
      </Row>

      <NoteModal kind={kind} show={editModal.open} onHide={editModal.hide} companyId={company || doc.company} noteId={doc.id}
        onSaved={() => { editModal.hide(); load() }} />
      <ReasonModal show={Boolean(reason)} onHide={() => setReason(null)} title={reason === 'reverse' ? `Reverse ${k.label}` : `Cancel ${k.label}`}
        submitLabel={reason === 'reverse' ? 'Reverse' : 'Cancel Note'} variant="danger" reasonRequired={reason === 'reverse'}
        message={reason === 'reverse' ? k.reverseMessage : 'The draft is dropped.'}
        onSubmit={async ({ reason: text }) => {
          try {
            const res = await k.api.action(id, reason, { reason: text })
            showToast(res?.message || 'Done', 'success')
            setReason(null)
            load()
          } catch (err) { showToast(err.message || 'Action failed', 'danger') }
        }} />
      <ActionConfirmModal show={Boolean(confirm)} onHide={() => setConfirm(null)} onConfirm={run}
        actionName={confirm === 'delete' ? 'Delete' : 'Submit for Approval'} variant={confirm === 'delete' ? 'danger' : 'success'}
        icon={confirm === 'delete' ? 'solar:trash-bin-trash-broken' : 'solar:check-circle-broken'}
        message={confirm === 'delete' ? `Delete this draft ${k.label.toLowerCase()}?` : k.submitMessage} itemName={doc.note_no} submitting={busy} />
    </PageAccessGuard>
  )
}

export default NoteDetail
