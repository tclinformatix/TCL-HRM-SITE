'use client'

import { useCallback, useEffect, useState } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { Badge, Card, CardBody, Col, Row, Table } from 'react-bootstrap'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import AppButton from '@/components/ui/AppButton'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard'
import { ReasonModal } from '@/components/sales/DocumentParts'
import ReceiptModal from '@/components/production/ReceiptModal'
import { productionOrderApi, productionReceiptApi } from '@/components/production/productionApi'
import { OUTPUT_ROLES, QC_STATES, RECEIPT_STATUSES, labelOf, money } from '@/components/production/productionHelpers'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'

const ACTIONS = ['view', 'update', 'delete', 'submit', 'qc', 'cancel', 'audit-view']
const qty = (v) => Number(v || 0).toFixed(3)

const STEPS = {
  delete: { label: 'Delete', variant: 'danger', icon: 'solar:trash-bin-trash-broken', message: 'Delete this draft receipt?' },
  submit: { label: 'Submit for Approval', variant: 'success', icon: 'solar:check-circle-broken', message: 'Send this receipt to its approvers? On approval the output goes into stock at standard cost and backflushed components are issued.' },
  release: { label: 'QC Release', variant: 'success', icon: 'solar:shield-check-broken', message: 'Release everything awaiting QC into available stock?' },
}

const ProductionReceiptPage = () => {
  const { id } = useParams()
  const router = useRouter()
  const company = useSearchParams().get('company') || ''
  const { loading: permissionsLoading, can } = useModulePermissions('production-execution', ACTIONS)
  const [doc, setDoc] = useState(null)
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [step, setStep] = useState(null)
  const [reasonFor, setReasonFor] = useState(null)
  const [busy, setBusy] = useState(false)
  const editModal = useModal()

  const load = useCallback(async () => {
    try {
      const receipt = (await productionReceiptApi.detail(id))?.data || null
      setDoc(receipt)
      if (receipt) setOrder((await productionOrderApi.detail(receipt.order))?.data || null)
    } catch (err) {
      showToast(err.message || 'Failed to load the receipt', 'danger')
    } finally {
      setLoading(false)
    }
  }, [id])
  useEffect(() => { load() }, [load])

  const orderPath = () => `/production-management/production-orders/${doc.order}?company=${company || doc.company}`

  const run = async () => {
    setBusy(true)
    try {
      if (step === 'delete') {
        await productionReceiptApi.remove(id)
        showToast('Receipt deleted', 'success')
        router.push(orderPath())
        return
      }
      const res = step === 'submit' ? await productionReceiptApi.submit(id) : await productionReceiptApi.action(id, 'qc-release')
      showToast(res?.message || 'Done', 'success')
      setStep(null)
      load()
    } catch (err) {
      showToast(err.message || 'Action failed', 'danger')
    } finally {
      setBusy(false)
    }
  }

  const withReason = async ({ reason }) => {
    try {
      const res = await productionReceiptApi.action(id, reasonFor === 'reject' ? 'qc-reject' : 'cancel', { reason })
      showToast(res?.message || 'Done', 'success')
      setReasonFor(null)
      load()
    } catch (err) {
      showToast(err.message || 'Action failed', 'danger')
    }
  }

  if (permissionsLoading || loading) return <LoadingComponent subName="Production Management" title="Production Receipt" message="Loading..." />
  if (!doc) return <div className="p-4 text-muted">Receipt not found.</div>

  // QC state is set when the receipt posts; before that only the header flag means anything.
  const posted = doc.status === 'POSTED' || doc.status === 'CANCELLED'
  const awaitingQc = doc.status === 'POSTED' && doc.lines.some((l) => l.qc_state === 'PENDING')
  const buttons = [
    doc.status === 'DRAFT' && can.delete && 'delete',
    awaitingQc && can.qc && 'release',
    doc.is_editable && can.submit && 'submit',
  ].filter(Boolean)
  const cancellable = ['DRAFT', 'REJECTED', 'POSTED'].includes(doc.status) && can.cancel

  return (
    <PageAccessGuard featureName="production-execution" requiredAction="view">
      <PageTitle title="Production Receipt" subName="Production Management" />
      <DetailsPageHeader
        record={{ id: doc.id, status: doc.status, status_display: labelOf(RECEIPT_STATUSES, doc.status) }}
        can={{ update: can.update, auditView: can.auditView }}
        modelName="Production Receipt"
        title={<span className="font-monospace">{doc.receipt_no}</span>}
        subTitle={`Output of ${doc.order_no} · ${doc.order_item}`}
        onBack={() => router.push(orderPath())}
        actions={['history']}
        canHistory={can.auditView}
        showDelete={false}
        historyFetchData={() => productionReceiptApi.history(id)}
        historyModelName={`Production receipt ${doc.receipt_no}`}
        signatory_details={doc.signatory_details ?? {}}
        signatory_history={doc.signatory_history ?? {}}
        signatoryModelName="productionreceipt"
        signatoryObjectId={doc.id}
        signatoryStatus={doc.status}
        onSignatorySuccess={load}
        extraActions={
          <>
            {cancellable && (
              <AppButton variant="soft-danger" size="sm" icon="solar:close-circle-broken" onClick={() => setReasonFor('cancel')}><span>Cancel Receipt</span></AppButton>
            )}
            {awaitingQc && can.qc && (
              <AppButton variant="soft-danger" size="sm" icon="solar:shield-cross-broken" onClick={() => setReasonFor('reject')}><span>QC Reject</span></AppButton>
            )}
            {doc.is_editable && can.update && order && (
              <AppButton variant="soft-warning" size="sm" icon="solar:pen-2-broken" onClick={editModal.show}><span>Edit</span></AppButton>
            )}
            {buttons.map((key) => (
              <AppButton key={key} variant={`soft-${STEPS[key].variant}`} size="sm" icon={STEPS[key].icon} onClick={() => setStep(key)}>
                <span>{STEPS[key].label}</span>
              </AppButton>
            ))}
          </>
        }
      />
      <Row className="gy-3">
        <Col lg={7}>
          <DetailsCard title="Receipt" className="h-100">
            <DetailsField label="Production Order" value={<span className="cursor-pointer text-primary" onClick={() => router.push(orderPath())}>{doc.order_no}</span>} xl={6} lg={6} />
            <DetailsField label="Date" value={doc.receipt_date} xl={6} lg={6} />
            <DetailsField label="Store" value={doc.warehouse_name} xl={6} lg={6} />
            <DetailsField label="Quality Check" value={doc.qc_required ? 'Required — output waits in quarantine' : 'Not required'} xl={6} lg={6} />
            <DetailsField label="Value at Standard" value={money(doc.total_value)} xl={6} lg={6} />
            <DetailsField label="Voucher" value={doc.voucher?.doc_no || '—'} xl={6} lg={6} />
            {doc.rejection_reason && <DetailsField label="Rejection Reason" value={doc.rejection_reason} xl={12} lg={12} />}
            {doc.cancel_reason && <DetailsField label="Cancel Reason" value={doc.cancel_reason} xl={12} lg={12} />}
            {doc.remarks && <DetailsField label="Remarks" value={doc.remarks} xl={12} lg={12} />}
          </DetailsCard>
        </Col>
        <Col lg={5}>
          <DetailsCard title="Backflushed Components" className="h-100">
            {doc.backflush_issues.length ? (
              <Table size="sm" className="fs-13 mb-0">
                <tbody>
                  {doc.backflush_issues.map((i) => (
                    <tr key={i.id}><td className="font-monospace">{i.issue_no}</td><td className="text-end font-monospace">{money(i.total_value)}</td><td className="text-end">{i.status}</td></tr>
                  ))}
                </tbody>
              </Table>
            ) : <div className="text-muted fs-13">{doc.status === 'POSTED' ? 'Nothing was backflushed.' : 'Backflush components are issued when the receipt is approved.'}</div>}
          </DetailsCard>
        </Col>
        <Col xs={12}>
          <Card className="border-0 shadow-sm">
            <CardBody className="p-3">
              <h6 className="fw-bold mb-2">Output ({doc.lines.length})</h6>
              <div className="table-responsive">
                <Table bordered hover size="sm" className="align-middle fs-13 mb-0">
                  <thead className="table-light"><tr><th>Item</th><th>Role</th><th className="text-end">Quantity</th><th className="text-end">Standard / unit</th><th className="text-end">Value</th><th>Batch</th><th className="text-center">QC</th></tr></thead>
                  <tbody>
                    {doc.lines.map((l) => (
                      <tr key={l.id}>
                        <td><span className="fw-semibold">{l.item_name}</span> <span className="text-muted fs-11">{l.item_sku}</span></td>
                        <td>{labelOf(OUTPUT_ROLES, l.role)}</td>
                        <td className="text-end font-monospace">{qty(l.quantity)} {l.uom_symbol}</td>
                        <td className="text-end font-monospace">{posted ? money(l.unit_value) : '—'}</td>
                        <td className="text-end font-monospace">{money(l.total_value)}</td>
                        <td>{l.batch_number || '—'}{l.serial_numbers?.length > 0 && <div className="text-muted fs-11">{l.serial_numbers.join(', ')}</div>}</td>
                        <td className="text-center">
                          {posted ? <Badge bg={`soft-${QC_STATES[l.qc_state]?.variant}`} className={`text-${QC_STATES[l.qc_state]?.variant}`}>{QC_STATES[l.qc_state]?.label}</Badge>
                            : <span className="text-muted fs-12">{doc.qc_required ? 'On approval' : '—'}</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            </CardBody>
          </Card>
        </Col>
      </Row>

      {order && (
        <ReceiptModal show={editModal.open} onHide={editModal.hide} order={order} receiptId={doc.id} onSaved={() => { editModal.hide(); load() }} />
      )}
      <ActionConfirmModal show={Boolean(step)} onHide={() => setStep(null)} onConfirm={run} actionName={step ? STEPS[step].label : ''}
        variant={step ? STEPS[step].variant : 'primary'} icon={step ? STEPS[step].icon : undefined} message={step ? STEPS[step].message : ''}
        itemName={doc.receipt_no} submitting={busy} />
      <ReasonModal show={Boolean(reasonFor)} onHide={() => setReasonFor(null)} onSubmit={withReason}
        title={reasonFor === 'reject' ? 'QC Reject' : 'Cancel Receipt'}
        message={reasonFor === 'reject'
          ? 'Everything awaiting QC leaves quarantine and is written off to the scrap loss account.'
          : 'A posted receipt is reversed: the output leaves stock, its voucher and its backflush issues are reversed. Not possible once the output has been used.'}
        submitLabel={reasonFor === 'reject' ? 'Reject' : 'Cancel It'} variant="danger" />
    </PageAccessGuard>
  )
}

export default ProductionReceiptPage
