'use client'

import { useCallback, useEffect, useState } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { Card, CardBody, Col, Row, Table } from 'react-bootstrap'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import StatusBadge from '@/components/ui/StatusBadge'
import AppButton from '@/components/ui/AppButton'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard'
import QuotationModal from '@/components/sales/QuotationModal'
import { pdfButton } from '@/components/sales/PdfButton'
import { DocumentLinesTable, PickLinesModal, ReasonModal } from '@/components/sales/DocumentParts'
import { SalesTotals } from '@/components/sales/SalesLinesEditor'
import { quotationApi, salesOrderApi } from '@/components/sales/salesApi'
import { ORDER_STATUSES, PDF_SOURCES, QUOTATION_STATUSES, labelOf, money } from '@/components/sales/salesHelpers'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'

const ACTIONS = ['view', 'update', 'delete', 'submit', 'revise', 'mark-lost', 'cancel', 'audit-view', 'export']
const LOST_REASONS = [
  { value: 'PRICE', label: 'Price too high' }, { value: 'COMPETITOR', label: 'Went to a competitor' },
  { value: 'DELIVERY', label: 'Delivery time' }, { value: 'SPECIFICATION', label: 'Specification / quality' },
  { value: 'NO_DECISION', label: 'No decision / project dropped' }, { value: 'EXPIRED', label: 'Expired without reply' },
  { value: 'OTHER', label: 'Other' },
]
const CONFIRM = {
  submit: { label: 'Submit for Approval', variant: 'success', icon: 'solar:check-circle-broken', message: 'Send this quotation to its approvers? It cannot be edited while they review it.' },
  revise: { label: 'Revise', variant: 'primary', icon: 'solar:copy-broken', message: 'Create the next revision as a draft? This revision is marked Revised.' },
  cancel: { label: 'Cancel Quotation', variant: 'danger', icon: 'solar:close-circle-broken', message: 'Cancel this quotation?' },
  delete: { label: 'Delete', variant: 'danger', icon: 'solar:trash-bin-trash-broken', message: 'Delete this draft quotation?' },
}

const QuotationDetailPage = () => {
  const { id } = useParams()
  const router = useRouter()
  const company = useSearchParams().get('company') || ''
  const { loading: permissionsLoading, can } = useModulePermissions('quotations', ACTIONS)
  const { can: orderCan } = useModulePermissions('sales-orders', ['create'])
  const [doc, setDoc] = useState(null)
  const [loading, setLoading] = useState(true)
  const [confirm, setConfirm] = useState(null)
  const [busy, setBusy] = useState(false)
  const editModal = useModal()
  const lostModal = useModal()
  const convertModal = useModal()
  const [warehouses, setWarehouses] = useState([])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setDoc((await quotationApi.detail(id))?.data || null)
    } catch (err) {
      showToast(err.message || 'Failed to load quotation', 'danger')
    } finally {
      setLoading(false)
    }
  }, [id])
  useEffect(() => { load() }, [load])
  useEffect(() => {
    if (!convertModal.open || !doc) return
    salesOrderApi.lookups(doc.company).then((r) => setWarehouses(r?.data?.warehouses || [])).catch(() => setWarehouses([]))
  }, [convertModal.open, doc])

  const goTo = (path) => router.push(`${path}?company=${company}`)

  const run = async () => {
    setBusy(true)
    try {
      if (confirm === 'delete') {
        await quotationApi.remove(id)
        showToast('Quotation deleted', 'success')
        return goTo('/sales-management/quotations')
      }
      const res = confirm === 'submit' ? await quotationApi.submit(id) : await quotationApi.action(id, confirm)
      showToast(res?.message || 'Done', 'success')
      setConfirm(null)
      if (confirm === 'revise' && res?.data?.id) goTo(`/sales-management/quotations/${res.data.id}`)
      else load()
    } catch (err) {
      showToast(err.message || 'Action failed', 'danger')
    } finally {
      setBusy(false)
    }
  }

  if (permissionsLoading || loading) return <LoadingComponent subName="Sales Management" title="Quotation" message="Loading..." />
  if (!doc) return <div className="p-4 text-muted">Quotation not found.</div>

  const status = doc.status
  const convertible = ['APPROVED', 'PARTIALLY_CONVERTED'].includes(status) && !doc.is_expired
  const nothingOrdered = doc.lines.every((l) => Number(l.ordered_quantity) === 0)
  const buttons = [
    status === 'DRAFT' && can.delete && 'delete',
    ['DRAFT', 'REJECTED', 'APPROVED'].includes(status) && can.cancel && 'cancel',
    ['APPROVED', 'REJECTED', 'LOST'].includes(status) && nothingOrdered && can.revise && 'revise',
    doc.is_editable && can.submit && 'submit',
  ].filter(Boolean)

  return (
    <PageAccessGuard featureName="quotations" requiredAction="view">
      <PageTitle title="Quotation Details" subName="Sales Management" />
      <DetailsPageHeader
        record={{ id: doc.id, status, status_display: labelOf(QUOTATION_STATUSES, status) }}
        can={{ update: can.update, auditView: can.auditView }}
        modelName="Quotation"
        title={<span className="font-monospace">{doc.display_no}</span>}
        subTitle={`${doc.customer_name} · ${money(doc.grand_total)}${doc.is_expired ? ' · expired' : ''}`}
        onBack={() => goTo('/sales-management/quotations')}
        actions={['history']}
        canHistory={can.auditView}
        showDelete={false}
        historyFetchData={() => quotationApi.history(id)}
        historyModelName={`Quotation: ${doc.display_no}`}
        signatory_details={doc.signatory_details ?? {}}
        signatory_history={doc.signatory_history ?? {}}
        signatoryModelName="quotation"
        signatoryObjectId={doc.id}
        signatoryStatus={status}
        onSignatorySuccess={load}
        extraActions={
          <>
            {can.export && pdfButton({ source: PDF_SOURCES.quotation, id: doc.id })}
            {doc.is_editable && can.update && <AppButton variant="soft-warning" size="sm" icon="solar:pen-2-broken" onClick={editModal.show}><span>Edit</span></AppButton>}
            {['DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED'].includes(status) && nothingOrdered && can.markLost && (
              <AppButton variant="soft-danger" size="sm" icon="solar:sad-circle-broken" onClick={lostModal.show}><span>Mark Lost</span></AppButton>
            )}
            {buttons.map((key) => (
              <AppButton key={key} variant={`soft-${CONFIRM[key].variant}`} size="sm" icon={CONFIRM[key].icon} onClick={() => setConfirm(key)}>
                <span>{CONFIRM[key].label}</span>
              </AppButton>
            ))}
            {convertible && orderCan.create && (
              <AppButton variant="soft-success" size="sm" icon="solar:cart-check-broken" onClick={convertModal.show}><span>Create Sales Order</span></AppButton>
            )}
          </>
        }
      />
      <Row className="gy-3">
        <Col lg={8}>
          <DetailsCard title="Quotation" className="h-100">
            <DetailsField label="Customer" value={`${doc.customer_name} (${doc.customer_code})`} xl={6} lg={6} />
            <DetailsField label="Reference" value={doc.customer_reference} xl={6} lg={6} />
            <DetailsField label="Date" value={doc.document_date} xl={4} lg={4} />
            <DetailsField label="Valid Until" value={doc.valid_until} xl={4} lg={4} />
            <DetailsField label="Payment Term" value={doc.payment_term_name} xl={4} lg={4} />
            <DetailsField label="Price List" value={doc.price_list_name || 'Automatic'} xl={4} lg={4} />
            <DetailsField label="Salesperson" value={doc.salesperson_name} xl={4} lg={4} />
            <DetailsField label="Ship To" value={doc.ship_to_label} xl={4} lg={4} />
            <DetailsField label="Project" value={doc.project_name} xl={4} lg={4} />
            <DetailsField label="Approved By" value={doc.approved_by_name} xl={4} lg={4} />
            {doc.lost_reason && <DetailsField label="Lost" value={`${labelOf(LOST_REASONS, doc.lost_reason)}${doc.lost_remarks ? ` — ${doc.lost_remarks}` : ''}`} xl={12} lg={12} />}
            {doc.rejection_reason && <DetailsField label="Rejection Reason" value={doc.rejection_reason} xl={12} lg={12} />}
            {doc.terms && <DetailsField label="Terms" value={doc.terms} xl={12} lg={12} />}
          </DetailsCard>
        </Col>
        <Col lg={4}>
          <DetailsCard title="Totals" className="h-100">
            <Col xs={12}><SalesTotals totals={{ gross: doc.gross_amount, discount: doc.discount_amount, net: doc.net_amount, tax: doc.tax_amount, total: doc.grand_total }} /></Col>
          </DetailsCard>
        </Col>
        <Col xs={12}>
          <Card className="border-0 shadow-sm"><CardBody className="p-3">
            <h6 className="fw-bold mb-2">Lines</h6>
            <DocumentLinesTable lines={doc.lines} extra={[{ key: 'ordered', label: 'Ordered', align: 'end', render: (l) => Number(l.ordered_quantity) }]} />
          </CardBody></Card>
        </Col>
        <Col lg={6}>
          <DetailsCard title="Revisions">
            <Table size="sm" className="fs-13 mb-0"><tbody>
              {doc.revisions.map((r) => (
                <tr key={r.id} className={r.id === doc.id ? 'table-active' : 'cursor-pointer'} onClick={() => r.id !== doc.id && goTo(`/sales-management/quotations/${r.id}`)}>
                  <td>R{r.revision}</td><td>{r.document_date}</td><td className="text-end font-monospace">{money(r.grand_total)}</td>
                  <td className="text-end"><StatusBadge value={r.status} status_display={labelOf(QUOTATION_STATUSES, r.status)} /></td>
                </tr>
              ))}
            </tbody></Table>
          </DetailsCard>
        </Col>
        <Col lg={6}>
          <DetailsCard title="Sales Orders">
            {doc.sales_orders.length === 0 ? <Col xs={12} className="text-muted fs-13">None yet.</Col> : (
              <Table size="sm" className="fs-13 mb-0"><tbody>
                {doc.sales_orders.map((o) => (
                  <tr key={o.id} className="cursor-pointer" onClick={() => goTo(`/sales-management/sales-orders/${o.id}`)}>
                    <td className="font-monospace">{o.order_no}</td><td>{o.document_date}</td><td className="text-end font-monospace">{money(o.grand_total)}</td>
                    <td className="text-end"><StatusBadge value={o.status} status_display={labelOf(ORDER_STATUSES, o.status)} /></td>
                  </tr>
                ))}
              </tbody></Table>
            )}
          </DetailsCard>
        </Col>
      </Row>

      <QuotationModal show={editModal.open} onHide={editModal.hide} companyId={company || doc.company} quotationId={doc.id}
        onSaved={() => { editModal.hide(); load() }} />
      <ReasonModal show={lostModal.open} onHide={lostModal.hide} title="Mark Quotation Lost" submitLabel="Mark Lost" choices={LOST_REASONS}
        choiceLabel="Why was it lost?" reasonRequired={false}
        onSubmit={async ({ reason, choice }) => {
          try {
            await quotationApi.action(id, 'mark-lost', { reason: choice, remarks: reason })
            showToast('Quotation marked as lost', 'success')
            lostModal.hide()
            load()
          } catch (err) { showToast(err.message || 'Action failed', 'danger') }
        }} />
      <PickLinesModal show={convertModal.open} onHide={convertModal.hide} title={`Create Sales Order from ${doc.display_no}`}
        submitLabel="Create Sales Order" warehouses={warehouses}
        lines={doc.lines.map((l) => ({ id: l.id, item_name: l.item_name, uom_symbol: l.uom_symbol, left: l.remaining_quantity }))}
        onSubmit={async ({ lines, warehouse }) => {
          try {
            const res = await salesOrderApi.fromQuotation({ quotation: doc.id, lines, warehouse })
            showToast(res?.message || 'Sales order created', 'success')
            convertModal.hide()
            goTo(`/sales-management/sales-orders/${res.data.id}`)
          } catch (err) { showToast(err.message || 'Could not create the order', 'danger') }
        }} />
      <ActionConfirmModal show={Boolean(confirm)} onHide={() => setConfirm(null)} onConfirm={run} actionName={confirm ? CONFIRM[confirm].label : ''}
        variant={confirm ? CONFIRM[confirm].variant : 'primary'} icon={confirm ? CONFIRM[confirm].icon : undefined}
        message={confirm ? CONFIRM[confirm].message : ''} itemName={doc.display_no} submitting={busy} />
    </PageAccessGuard>
  )
}

export default QuotationDetailPage
