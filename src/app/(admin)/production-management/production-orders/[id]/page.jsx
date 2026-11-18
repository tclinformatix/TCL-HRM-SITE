'use client'

import { useCallback, useEffect, useState } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { Badge, Card, CardBody, Col, Row, Table } from 'react-bootstrap'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import StatusBadge from '@/components/ui/StatusBadge'
import AppButton from '@/components/ui/AppButton'
import CardTabs from '@/components/ui/CardTabs'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard'
import { ReasonModal } from '@/components/sales/DocumentParts'
import OrderModal from '@/components/production/OrderModal'
import IssueModal from '@/components/production/IssueModal'
import LogModal from '@/components/production/LogModal'
import ReceiptModal from '@/components/production/ReceiptModal'
import OrderCostPanel from '@/components/production/OrderCostPanel'
import { pdfButton } from '@/components/sales/PdfButton'
import { PDF_SOURCES } from '@/components/sales/salesHelpers'
import {
  operationLogApi, productionCostingApi, productionIssueApi, productionOrderApi, productionReceiptApi,
} from '@/components/production/productionApi'
import {
  ISSUE_KINDS, ISSUE_STATUSES, ORDER_SOURCES, ORDER_STATUSES, OUTPUT_ROLES, RECEIPT_STATUSES, isActiveOrder, labelOf, money,
  outstandingQuantity,
} from '@/components/production/productionHelpers'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'

const ORDER_ACTIONS = ['view', 'create', 'update', 'delete', 'submit', 'release', 'complete', 'cancel', 'audit-view', 'export']
const EXEC_ACTIONS = ['view', 'create', 'post', 'cancel']
const COST_ACTIONS = ['view', 'close', 'reopen']
const BASE = '/production-management/production-orders'
const qty = (v) => Number(v || 0).toFixed(3)

/** Lifecycle buttons and the confirmation each one asks for. */
const STEPS = {
  delete: { label: 'Delete', variant: 'danger', icon: 'solar:trash-bin-trash-broken', message: 'Delete this draft production order?' },
  submit: { label: 'Submit for Approval', variant: 'success', icon: 'solar:check-circle-broken', message: 'Send this order to its approvers? It cannot be edited while they review it.' },
  release: { label: 'Release', variant: 'primary', icon: 'solar:play-circle-broken', message: "Release to the plant? Today's BOM roll-up becomes the order's standard cost, and the components are held in the plant store." },
  complete: { label: 'Complete', variant: 'success', icon: 'solar:flag-broken', message: 'No more production on this order? Unused component holds are dropped; nothing more can be issued, logged or received.' },
  close: { label: 'Close & Post Variance', variant: 'success', icon: 'solar:lock-keyhole-broken', message: 'Close the order? What is left in WIP is posted to the production variance account.' },
}

const ProductionOrderDetailPage = () => {
  const { id } = useParams()
  const router = useRouter()
  const company = useSearchParams().get('company') || ''
  const { loading: permissionsLoading, can } = useModulePermissions('production-orders', ORDER_ACTIONS)
  const { can: exec } = useModulePermissions('production-execution', EXEC_ACTIONS)
  const { can: cost } = useModulePermissions('production-costing', COST_ACTIONS)
  const [doc, setDoc] = useState(null)
  const [records, setRecords] = useState({ issues: [], logs: [], receipts: [] })
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('components')
  const [step, setStep] = useState(null)
  const [reasonFor, setReasonFor] = useState(null)
  const [issueKind, setIssueKind] = useState(null)
  const [busy, setBusy] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const editModal = useModal()
  const logModal = useModal()
  const receiptModal = useModal()

  const load = useCallback(async () => {
    try {
      const [orderRes, issues, logs, receipts] = await Promise.all([
        productionOrderApi.detail(id),
        productionIssueApi.fetch({ order: id, page_size: 100 }),
        operationLogApi.fetch({ order: id, page_size: 100 }),
        productionReceiptApi.fetch({ order: id, page_size: 100 }),
      ])
      setDoc(orderRes?.data || null)
      setRecords({ issues: issues?.results || [], logs: logs?.results || [], receipts: receipts?.results || [] })
      setRefreshKey((k) => k + 1)
    } catch (err) {
      showToast(err.message || 'Failed to load the production order', 'danger')
    } finally {
      setLoading(false)
    }
  }, [id])
  useEffect(() => { load() }, [load])

  const run = async () => {
    setBusy(true)
    try {
      if (step === 'delete') {
        await productionOrderApi.remove(id)
        showToast('Production order deleted', 'success')
        router.push(`${BASE}?company=${company}`)
        return
      }
      const res = step === 'submit' ? await productionOrderApi.submit(id)
        : step === 'close' ? await productionCostingApi.close(id)
          : await productionOrderApi.action(id, step)
      showToast(res?.message || 'Done', 'success')
      ;(res?.warnings || []).forEach((w) => showToast(w, 'warning'))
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
      const { kind, record } = reasonFor
      const res = kind === 'order' ? await productionOrderApi.action(id, 'cancel', { reason })
        : kind === 'reopen' ? await productionCostingApi.reopen(id, reason)
          : kind === 'issue' ? await productionIssueApi.action(record.id, 'cancel', { reason })
            : await operationLogApi.action(record.id, 'cancel', { reason })
      showToast(res?.message || 'Done', 'success')
      setReasonFor(null)
      load()
    } catch (err) {
      showToast(err.message || 'Action failed', 'danger')
    }
  }

  const postIssue = async (issue) => {
    try {
      showToast((await productionIssueApi.action(issue.id, 'post'))?.message || 'Posted', 'success')
      load()
    } catch (err) {
      showToast(err.message || 'Post failed', 'danger')
    }
  }

  if (permissionsLoading || loading) return <LoadingComponent subName="Production Management" title="Production Order" message="Loading..." />
  if (!doc) return <div className="p-4 text-muted">Production order not found.</div>

  const active = isActiveOrder(doc.status)
  const buttons = [
    doc.status === 'DRAFT' && can.delete && 'delete',
    doc.is_editable && can.submit && 'submit',
    doc.status === 'APPROVED' && can.release && 'release',
    active && can.complete && Number(doc.received_quantity) > 0 && 'complete',
    doc.status === 'COMPLETED' && cost.close && 'close',
  ].filter(Boolean)
  // Cancelling is only possible while nothing is posted (or awaiting approval) on the order.
  const hasPostings = [...records.issues, ...records.logs, ...records.receipts].some((r) => ['POSTED', 'PENDING_APPROVAL'].includes(r.status))
  const cancellable = ['DRAFT', 'REJECTED', 'APPROVED', 'RELEASED', 'IN_PROGRESS'].includes(doc.status) && !hasPostings && can.cancel
  const goTo = (path) => router.push(`${path}?company=${company || doc.company}`)

  return (
    <PageAccessGuard featureName="production-orders" requiredAction="view">
      <PageTitle title="Production Order" subName="Production Management" />
      <DetailsPageHeader
        record={{ id: doc.id, status: doc.status, status_display: labelOf(ORDER_STATUSES, doc.status) }}
        can={{ update: can.update, auditView: can.auditView }}
        modelName="Production Order"
        title={<span className="font-monospace">{doc.order_no}</span>}
        subTitle={`${qty(doc.quantity)} ${doc.uom_symbol} of ${doc.item_name}`}
        onBack={() => goTo(BASE)}
        actions={['history']}
        canHistory={can.auditView}
        showDelete={false}
        historyFetchData={() => productionOrderApi.history(id)}
        historyModelName={`Production order ${doc.order_no}`}
        signatory_details={doc.signatory_details ?? {}}
        signatory_history={doc.signatory_history ?? {}}
        signatoryModelName="productionorder"
        signatoryObjectId={doc.id}
        signatoryStatus={doc.status}
        onSignatorySuccess={load}
        extraActions={
          <>
            {can.export && pdfButton({ source: PDF_SOURCES.productionOrder, id: doc.id, label: 'Job Card' })}
            {cancellable && (
              <AppButton variant="soft-danger" size="sm" icon="solar:close-circle-broken" onClick={() => setReasonFor({ kind: 'order' })}><span>Cancel Order</span></AppButton>
            )}
            {doc.status === 'CLOSED' && cost.reopen && (
              <AppButton variant="soft-warning" size="sm" icon="solar:lock-keyhole-unlocked-broken" onClick={() => setReasonFor({ kind: 'reopen' })}><span>Reopen</span></AppButton>
            )}
            {doc.is_editable && can.update && (
              <AppButton variant="soft-warning" size="sm" icon="solar:pen-2-broken" onClick={editModal.show}><span>Edit</span></AppButton>
            )}
            {active && exec.create && (
              <>
                <AppButton variant="soft-secondary" size="sm" icon="solar:undo-left-broken" onClick={() => setIssueKind('RETURN')}><span>Return</span></AppButton>
                <AppButton variant="soft-primary" size="sm" icon="solar:box-minimalistic-broken" onClick={() => setIssueKind('ISSUE')}><span>Issue</span></AppButton>
                {doc.operations.length > 0 && <AppButton variant="soft-primary" size="sm" icon="solar:clock-circle-broken" onClick={logModal.show}><span>Log Hours</span></AppButton>}
                <AppButton variant="soft-success" size="sm" icon="solar:inbox-in-broken" onClick={receiptModal.show}><span>Receive Output</span></AppButton>
              </>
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
          <DetailsCard title="Production Order" className="h-100">
            <DetailsField label="Makes" value={`${doc.item_name} (${doc.item_sku})`} xl={6} lg={6} />
            <DetailsField label="Quantity" value={`${qty(doc.quantity)} ${doc.uom_symbol} · received ${qty(doc.received_quantity)}`} xl={6} lg={6} />
            <DetailsField label="BOM" value={<span className="cursor-pointer text-primary" onClick={() => goTo(`/production-management/bom/${doc.bom}`)}>{doc.bom_code} v{doc.bom_version}</span>} xl={6} lg={6} />
            <DetailsField label="Routing" value={doc.routing ? <span className="cursor-pointer text-primary" onClick={() => goTo(`/production-management/routings/${doc.routing}`)}>{doc.routing_code}</span> : 'None'} xl={6} lg={6} />
            <DetailsField label="Plant Store" value={doc.warehouse_name} xl={6} lg={6} />
            <DetailsField label="Cost Center" value={doc.cost_center_name} xl={6} lg={6} />
            <DetailsField label="Source" value={doc.sales_order_no ? (
              <span className="cursor-pointer text-primary" onClick={() => goTo(`/sales-management/sales-orders/${doc.sales_order_id}`)}>{doc.sales_order_no}</span>
            ) : labelOf(ORDER_SOURCES, doc.source)} xl={6} lg={6} />
            <DetailsField label="Planned" value={`${doc.planned_start}${doc.planned_end ? ` → ${doc.planned_end}` : ''}`} xl={6} lg={6} />
            <DetailsField label="Created By" value={doc.created_by_name} xl={6} lg={6} />
            <DetailsField label="Approved By" value={doc.approved_by_name} xl={6} lg={6} />
            {doc.rejection_reason && <DetailsField label="Rejection Reason" value={doc.rejection_reason} xl={12} lg={12} />}
            {doc.cancel_reason && <DetailsField label="Cancel Reason" value={doc.cancel_reason} xl={12} lg={12} />}
            {doc.remarks && <DetailsField label="Remarks" value={doc.remarks} xl={12} lg={12} />}
          </DetailsCard>
        </Col>
        <Col lg={5}>
          <DetailsCard title="Standard Cost" className="h-100">
            {doc.released_at ? (
              <>
                <DetailsField label="Frozen On" value={doc.standard_date} xl={6} lg={6} />
                <DetailsField label="Unit Cost" value={`${money(doc.std_unit_cost)} / ${doc.uom_symbol}`} xl={6} lg={6} />
                <DetailsField label="Material" value={money(doc.std_material)} xl={6} lg={6} />
                <DetailsField label="Conversion" value={money(doc.std_conversion)} xl={6} lg={6} />
                <DetailsField label="By-product Recovery" value={money(doc.std_recovery)} xl={6} lg={6} />
                <DetailsField label="Batch Cost" value={`${money(doc.std_batch_cost)} (main ${Number(doc.main_cost_share)}%)`} xl={6} lg={6} />
              </>
            ) : <div className="text-muted fs-13">Set when the order is released: the BOM roll-up for this quantity on the release date.</div>}
          </DetailsCard>
        </Col>
        <Col xs={12}>
          <CardTabs activeKey={tab} onSelect={setTab} tabs={[
            { eventKey: 'components', label: 'Components', icon: 'solar:box-broken', badge: doc.components.length },
            { eventKey: 'operations', label: 'Operations', icon: 'solar:settings-minimalistic-broken', badge: doc.operations.length },
            { eventKey: 'outputs', label: 'Outputs', icon: 'solar:inbox-in-broken', badge: doc.outputs.length },
            { eventKey: 'issues', label: 'Issues', icon: 'solar:box-minimalistic-broken', badge: records.issues.length },
            { eventKey: 'logs', label: 'Logs', icon: 'solar:clock-circle-broken', badge: records.logs.length },
            { eventKey: 'receipts', label: 'Receipts', icon: 'solar:inbox-in-broken', badge: records.receipts.length },
            ...(doc.released_at && cost.view ? [{ eventKey: 'cost', label: 'Cost & Variance', icon: 'solar:calculator-broken' }] : []),
          ]} />
        </Col>
        <Col xs={12}>
          {tab === 'cost' ? <OrderCostPanel orderId={doc.id} refreshKey={refreshKey} /> : (
            <Card className="border-0 shadow-sm">
              <CardBody className="p-3">
                <div className="table-responsive">
                  {tab === 'components' && (
                    <Table bordered hover size="sm" className="align-middle fs-13 mb-0">
                      <thead className="table-light"><tr><th>Component</th><th>Issue</th><th className="text-end">Required</th><th className="text-end">Held</th><th className="text-end">Issued (net)</th><th className="text-end">Outstanding</th><th className="text-end">Std Cost / unit</th><th className="text-end">Issued Value</th></tr></thead>
                      <tbody>
                        {doc.components.map((c) => (
                          <tr key={c.id}>
                            <td><span className="fw-semibold">{c.item_name}</span> <span className="text-muted fs-11">{c.item_sku}</span>{c.operation_sequence && <span className="text-muted fs-11"> · op {c.operation_sequence}</span>}</td>
                            <td>{c.issue_method === 'BACKFLUSH' ? <Badge bg="soft-info" className="text-info">Backflush</Badge> : 'Manual'}</td>
                            <td className="text-end font-monospace">{qty(c.required_quantity)} {c.uom_symbol}</td>
                            <td className="text-end font-monospace">{qty(c.reserved_quantity)}</td>
                            <td className="text-end font-monospace">{qty(c.issued_quantity)}</td>
                            <td className="text-end font-monospace">{qty(outstandingQuantity(c))}</td>
                            <td className="text-end font-monospace">{doc.released_at ? money(c.std_unit_cost) : '—'}</td>
                            <td className="text-end font-monospace">{money(c.issued_value)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  )}
                  {tab === 'operations' && (
                    <Table bordered hover size="sm" className="align-middle fs-13 mb-0">
                      <thead className="table-light"><tr><th>Operation</th><th>Work Center</th><th className="text-end">Planned h</th><th className="text-end">Labour h</th><th className="text-end">Machine h</th><th className="text-end">Output</th><th className="text-end">Standard</th><th className="text-end">Absorbed</th></tr></thead>
                      <tbody>
                        {doc.operations.map((o) => (
                          <tr key={o.id}>
                            <td>{o.sequence} · {o.name}{o.is_milestone && <Badge bg="soft-primary" className="text-primary ms-1">Milestone</Badge>}</td>
                            <td>{o.work_center_name} <span className="text-muted fs-11">{o.work_center_code}</span></td>
                            <td className="text-end font-monospace">{Number(o.planned_hours)}</td>
                            <td className="text-end font-monospace">{Number(o.actual_labour_hours)}</td>
                            <td className="text-end font-monospace">{Number(o.actual_machine_hours)}</td>
                            <td className="text-end font-monospace">{qty(o.output_quantity)}</td>
                            <td className="text-end font-monospace">{money(o.std_total)}</td>
                            <td className="text-end font-monospace">{money(o.absorbed_total)}</td>
                          </tr>
                        ))}
                        {!doc.operations.length && <tr><td colSpan={8} className="text-center text-muted">The BOM has no routing.</td></tr>}
                      </tbody>
                    </Table>
                  )}
                  {tab === 'outputs' && (
                    <Table bordered hover size="sm" className="align-middle fs-13 mb-0">
                      <thead className="table-light"><tr><th>Item</th><th>Role</th><th className="text-end">Planned</th><th className="text-end">Received</th><th className="text-end">Standard / unit</th><th className="text-end">Received Value</th></tr></thead>
                      <tbody>
                        {doc.outputs.map((o) => (
                          <tr key={o.id}>
                            <td><span className="fw-semibold">{o.item_name}</span> <span className="text-muted fs-11">{o.item_sku}</span></td>
                            <td>{labelOf(OUTPUT_ROLES, o.role)}{o.role === 'CO_PRODUCT' && ` · ${Number(o.cost_share_percent)}%`}</td>
                            <td className="text-end font-monospace">{qty(o.planned_quantity)} {o.uom_symbol}</td>
                            <td className="text-end font-monospace">{qty(o.received_quantity)}</td>
                            <td className="text-end font-monospace">{doc.released_at ? money(o.std_unit_value) : '—'}</td>
                            <td className="text-end font-monospace">{money(o.received_value)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  )}
                  {tab === 'issues' && (
                    <Table bordered hover size="sm" className="align-middle fs-13 mb-0">
                      <thead className="table-light"><tr><th>No.</th><th>Kind</th><th>Date</th><th>Lines</th><th className="text-end">Value</th><th>Voucher</th><th className="text-center">Status</th><th style={{ width: 150 }} /></tr></thead>
                      <tbody>
                        {records.issues.map((i) => (
                          <tr key={i.id}>
                            <td className="font-monospace">{i.issue_no}{i.receipt_no && <div className="text-muted fs-11">backflush · {i.receipt_no}</div>}</td>
                            <td>{labelOf(ISSUE_KINDS, i.kind)}</td>
                            <td>{i.issue_date}</td>
                            <td className="fs-12">{i.lines.map((l) => `${l.item_name} ${qty(l.quantity)} ${l.uom_symbol}`).join(', ')}</td>
                            <td className="text-end font-monospace">{money(i.total_value)}</td>
                            <td className="font-monospace fs-12">{i.voucher?.doc_no || '—'}</td>
                            <td className="text-center"><StatusBadge value={i.status} status_display={labelOf(ISSUE_STATUSES, i.status)} /></td>
                            <td className="text-end">
                              <div className="d-flex gap-1 justify-content-end">
                                {i.status !== 'CANCELLED' && !i.receipt && active && exec.cancel && (
                                  <AppButton size="sm" variant="soft-danger" onClick={() => setReasonFor({ kind: 'issue', record: i })}>Cancel</AppButton>
                                )}
                                {i.status === 'DRAFT' && active && exec.post && <AppButton size="sm" variant="soft-success" onClick={() => postIssue(i)}>Post</AppButton>}
                              </div>
                            </td>
                          </tr>
                        ))}
                        {!records.issues.length && <tr><td colSpan={8} className="text-center text-muted">Nothing issued yet.</td></tr>}
                      </tbody>
                    </Table>
                  )}
                  {tab === 'logs' && (
                    <Table bordered hover size="sm" className="align-middle fs-13 mb-0">
                      <thead className="table-light"><tr><th>No.</th><th>Date</th><th>Operation</th><th className="text-end">Labour h</th><th className="text-end">Machine h</th><th className="text-end">Output</th><th className="text-end">Absorbed</th><th>Voucher</th><th className="text-center">Status</th><th /></tr></thead>
                      <tbody>
                        {records.logs.map((l) => (
                          <tr key={l.id}>
                            <td className="font-monospace">{l.log_no}</td><td>{l.log_date}</td>
                            <td>{l.operation_sequence} · {l.operation_name} <span className="text-muted fs-11">{l.work_center_name}</span></td>
                            <td className="text-end font-monospace">{Number(l.labour_hours)}</td>
                            <td className="text-end font-monospace">{Number(l.machine_hours)}</td>
                            <td className="text-end font-monospace">{qty(l.output_quantity)}</td>
                            <td className="text-end font-monospace">{money(l.total_amount)}</td>
                            <td className="font-monospace fs-12">{l.voucher?.doc_no || '—'}</td>
                            <td className="text-center"><StatusBadge value={l.status} /></td>
                            <td className="text-end">{l.status === 'POSTED' && active && exec.cancel && (
                              <AppButton size="sm" variant="soft-danger" onClick={() => setReasonFor({ kind: 'log', record: l })}>Cancel</AppButton>)}</td>
                          </tr>
                        ))}
                        {!records.logs.length && <tr><td colSpan={10} className="text-center text-muted">No hours logged yet.</td></tr>}
                      </tbody>
                    </Table>
                  )}
                  {tab === 'receipts' && (
                    <Table bordered hover size="sm" className="align-middle fs-13 mb-0">
                      <thead className="table-light"><tr><th>No.</th><th>Date</th><th>QC</th><th className="text-end">Value</th><th className="text-center">Status</th></tr></thead>
                      <tbody>
                        {records.receipts.map((r) => (
                          <tr key={r.id} className="cursor-pointer" onClick={() => goTo(`/production-management/production-execution/receipts/${r.id}`)}>
                            <td className="font-monospace text-primary">{r.receipt_no}</td><td>{r.receipt_date}</td>
                            <td>{r.qc_required ? 'Required' : '—'}</td>
                            <td className="text-end font-monospace">{money(r.total_value)}</td>
                            <td className="text-center"><StatusBadge value={r.status} status_display={labelOf(RECEIPT_STATUSES, r.status)} /></td>
                          </tr>
                        ))}
                        {!records.receipts.length && <tr><td colSpan={5} className="text-center text-muted">No output received yet.</td></tr>}
                      </tbody>
                    </Table>
                  )}
                </div>
              </CardBody>
            </Card>
          )}
        </Col>
      </Row>

      <OrderModal show={editModal.open} onHide={editModal.hide} companyId={company || doc.company} orderId={doc.id}
        onSaved={() => { editModal.hide(); load() }} />
      <IssueModal show={Boolean(issueKind)} onHide={() => setIssueKind(null)} order={doc} kind={issueKind || 'ISSUE'}
        onSaved={() => { setIssueKind(null); setTab('issues'); load() }} />
      <LogModal show={logModal.open} onHide={logModal.hide} order={doc} onSaved={() => { logModal.hide(); setTab('logs'); load() }} />
      <ReceiptModal show={receiptModal.open} onHide={receiptModal.hide} order={doc}
        onSaved={(receipt) => { receiptModal.hide(); if (receipt?.id) goTo(`/production-management/production-execution/receipts/${receipt.id}`); else load() }} />
      <ActionConfirmModal show={Boolean(step)} onHide={() => setStep(null)} onConfirm={run} actionName={step ? STEPS[step].label : ''}
        variant={step ? STEPS[step].variant : 'primary'} icon={step ? STEPS[step].icon : undefined} message={step ? STEPS[step].message : ''}
        itemName={doc.order_no} submitting={busy} />
      <ReasonModal show={Boolean(reasonFor)} onHide={() => setReasonFor(null)} onSubmit={withReason}
        title={{ order: 'Cancel Production Order', reopen: 'Reopen Production Order', issue: 'Cancel Issue', log: 'Cancel Operation Log' }[reasonFor?.kind] || ''}
        message={{
          order: 'Only possible while nothing is posted on the order. Component holds are released.',
          reopen: 'The variance voucher is reversed and the order goes back to Completed.',
          issue: 'A posted issue or return is reversed: stock goes back where it was and its voucher is reversed.',
          log: 'The absorbed conversion is reversed.',
        }[reasonFor?.kind] || ''}
        submitLabel={reasonFor?.kind === 'reopen' ? 'Reopen' : 'Cancel It'} variant={reasonFor?.kind === 'reopen' ? 'warning' : 'danger'} />
    </PageAccessGuard>
  )
}

export default ProductionOrderDetailPage
