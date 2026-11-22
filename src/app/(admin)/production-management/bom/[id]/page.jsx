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
import BomModal from '@/components/production/BomModal'
import BomCostPanel from '@/components/production/BomCostPanel'
import { bomApi } from '@/components/production/productionApi'
import { BOM_STATUSES, ISSUE_METHODS, OUTPUT_TYPES, grossQuantity, labelOf, money } from '@/components/production/productionHelpers'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'

const ACTIONS = ['view', 'create', 'update', 'delete', 'submit', 'audit-view']
const BASE = '/production-management/bom'

/** Lifecycle buttons and the confirmation each one asks for. */
const STEPS = {
  submit: { label: 'Submit for Approval', variant: 'success', icon: 'solar:check-circle-broken', message: 'Send this BOM to its approvers? It cannot be edited while they review it.' },
  version: { label: 'New Version', variant: 'primary', icon: 'solar:copy-broken', message: 'Create the next version as a draft? Production keeps using the current version until the new one is approved.' },
  archive: { label: 'Archive', variant: 'danger', icon: 'solar:archive-broken', message: 'Archive this BOM? Production stops using it immediately.' },
  delete: { label: 'Delete', variant: 'danger', icon: 'solar:trash-bin-trash-broken', message: 'Delete this draft BOM?' },
}

const BomDetailPage = () => {
  const { id } = useParams()
  const router = useRouter()
  const company = useSearchParams().get('company') || ''
  const { loading: permissionsLoading, can } = useModulePermissions('bom', ACTIONS)
  const [doc, setDoc] = useState(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('structure')
  const [step, setStep] = useState(null)
  const [busy, setBusy] = useState(false)
  const editModal = useModal()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setDoc((await bomApi.detail(id))?.data || null)
    } catch (err) {
      showToast(err.message || 'Failed to load BOM', 'danger')
    } finally {
      setLoading(false)
    }
  }, [id])
  useEffect(() => { load() }, [load])

  const run = async () => {
    setBusy(true)
    try {
      if (step === 'delete') {
        await bomApi.remove(id)
        showToast('BOM deleted', 'success')
        router.push(`${BASE}?company=${company}`)
        return
      }
      const res = step === 'submit' ? await bomApi.submit(id) : await bomApi.action(id, step === 'version' ? 'new-version' : 'archive')
      showToast(res?.message || 'Done', 'success')
      ;(res?.warnings || []).forEach((w) => showToast(w, 'warning'))
      setStep(null)
      if (step === 'version' && res?.data?.id) router.push(`${BASE}/${res.data.id}?company=${company}`)
      else load()
    } catch (err) {
      showToast(err.message || 'Action failed', 'danger')
    } finally {
      setBusy(false)
    }
  }

  if (permissionsLoading || loading) return <LoadingComponent subName="Production Management" title="Bill of Material" message="Loading..." />
  if (!doc) return <div className="p-4 text-muted">BOM not found.</div>

  const latest = doc.versions?.[0]?.id === doc.id
  const buttons = [
    doc.status === 'DRAFT' && can.delete && 'delete',
    doc.status === 'APPROVED' && can.update && 'archive',
    doc.status === 'APPROVED' && latest && can.create && 'version',
    doc.is_editable && can.submit && 'submit',
  ].filter(Boolean)

  return (
    <PageAccessGuard featureName="bom" requiredAction="view">
      <PageTitle title="Bill of Material" subName="Production Management" />
      <DetailsPageHeader
        record={{ id: doc.id, status: doc.status, status_display: labelOf(BOM_STATUSES, doc.status) }}
        can={{ update: can.update, auditView: can.auditView }}
        modelName="Bill of Material"
        title={<div className="d-flex align-items-center gap-2"><span className="font-monospace">{doc.code}</span><Badge bg="soft-info" className="text-info">v{doc.version}</Badge><span>{doc.name}</span></div>}
        subTitle={`${Number(doc.output_quantity)} ${doc.output_uom_symbol} of ${doc.item_name}`}
        onBack={() => router.push(`${BASE}?company=${company}`)}
        actions={['history']}
        canHistory={can.auditView}
        showDelete={false}
        historyFetchData={() => bomApi.history(id)}
        historyModelName={`BOM: ${doc.code} v${doc.version}`}
        signatory_details={doc.signatory_details ?? {}}
        signatory_history={doc.signatory_history ?? {}}
        signatoryModelName="billofmaterial"
        signatoryObjectId={doc.id}
        signatoryStatus={doc.status}
        onSignatorySuccess={load}
        extraActions={
          <>
            {doc.is_editable && can.update && (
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
          <DetailsCard title="Bill of Material" className="h-100">
            <DetailsField label="Makes" value={`${doc.item_name} (${doc.item_sku})`} xl={6} lg={6} />
            <DetailsField label="Batch Output" value={`${Number(doc.output_quantity)} ${doc.output_uom_symbol}`} xl={6} lg={6} />
            <DetailsField label="Routing" value={doc.routing ? (
              <span className="cursor-pointer text-primary" onClick={() => router.push(`/production-management/routings/${doc.routing}?company=${company}`)}>{doc.routing_name} ({doc.routing_code})</span>
            ) : 'None'} xl={6} lg={6} />
            <DetailsField label="Default" value={doc.is_default ? 'Default BOM for the item' : 'Alternate'} xl={6} lg={6} />
            <DetailsField label="Valid From" value={doc.valid_from} xl={6} lg={6} />
            <DetailsField label="Main Product Cost Share" value={`${Number(doc.main_cost_share)}%`} xl={6} lg={6} />
            <DetailsField label="Created By" value={doc.created_by_name} xl={6} lg={6} />
            <DetailsField label="Approved By" value={doc.approved_by_name} xl={6} lg={6} />
            {doc.rejection_reason && <DetailsField label="Rejection Reason" value={doc.rejection_reason} xl={12} lg={12} />}
            {doc.remarks && <DetailsField label="Remarks" value={doc.remarks} xl={12} lg={12} />}
          </DetailsCard>
        </Col>
        <Col lg={5}>
          <DetailsCard title="Versions" className="h-100">
            <Table size="sm" className="fs-13 mb-0">
              <tbody>
                {(doc.versions || []).map((v) => (
                  <tr key={v.id} className={v.id === doc.id ? 'table-active' : 'cursor-pointer'}
                    onClick={() => v.id !== doc.id && router.push(`${BASE}/${v.id}?company=${company}`)}>
                    <td>v{v.version}</td><td>from {v.valid_from}</td>
                    <td className="text-end"><StatusBadge value={v.status} status_display={labelOf(BOM_STATUSES, v.status)} /></td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </DetailsCard>
        </Col>
        <Col xs={12}>
          <CardTabs activeKey={tab} onSelect={setTab} tabs={[
            { eventKey: 'structure', label: 'Structure', icon: 'solar:layers-minimalistic-broken', badge: doc.components.length },
            { eventKey: 'cost', label: 'Explosion & Cost', icon: 'solar:calculator-broken' },
          ]} />
        </Col>
        {tab === 'structure' && (
          <>
            <Col xs={12}>
              <Card className="border-0 shadow-sm">
                <CardBody className="p-3">
                  <h6 className="fw-bold mb-2">Components ({doc.components.length})</h6>
                  <div className="table-responsive">
                    <Table bordered hover size="sm" className="align-middle fs-13 mb-0">
                      <thead className="table-light"><tr><th>Item</th><th className="text-end">Quantity</th><th className="text-end">Scrap %</th><th className="text-end">Gross</th><th>Issue</th><th>At Operation</th></tr></thead>
                      <tbody>
                        {doc.components.map((c) => (
                          <tr key={c.id}>
                            <td><span className="fw-semibold">{c.item_name}</span> <span className="text-muted fs-11">{c.item_sku}</span>{c.is_producible && <Badge bg="soft-primary" className="text-primary ms-1">Producible</Badge>}</td>
                            <td className="text-end font-monospace">{Number(c.quantity)} {c.uom_symbol}</td>
                            <td className="text-end font-monospace">{Number(c.scrap_percent)}</td>
                            <td className="text-end font-monospace">{grossQuantity(c.quantity, c.scrap_percent).toFixed(3)} {c.uom_symbol}</td>
                            <td>{labelOf(ISSUE_METHODS, c.issue_method)}</td>
                            <td>{c.operation_sequence ?? 'Start'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </div>
                </CardBody>
              </Card>
            </Col>
            {doc.outputs.length > 0 && (
              <Col xs={12}>
                <Card className="border-0 shadow-sm">
                  <CardBody className="p-3">
                    <h6 className="fw-bold mb-2">Co-products & By-products ({doc.outputs.length})</h6>
                    <Table bordered hover size="sm" className="align-middle fs-13 mb-0">
                      <thead className="table-light"><tr><th>Item</th><th>Type</th><th className="text-end">Quantity</th><th className="text-end">Cost Share %</th><th className="text-end">Recovery / unit</th></tr></thead>
                      <tbody>
                        {doc.outputs.map((o) => (
                          <tr key={o.id}>
                            <td><span className="fw-semibold">{o.item_name}</span> <span className="text-muted fs-11">{o.item_sku}</span></td>
                            <td>{labelOf(OUTPUT_TYPES, o.output_type)}</td>
                            <td className="text-end font-monospace">{Number(o.quantity)} {o.uom_symbol}</td>
                            <td className="text-end font-monospace">{o.output_type === 'CO_PRODUCT' ? Number(o.cost_share_percent) : '—'}</td>
                            <td className="text-end font-monospace">{o.output_type === 'BY_PRODUCT' ? money(o.recovery_unit_value) : '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </CardBody>
                </Card>
              </Col>
            )}
          </>
        )}
        {tab === 'cost' && <Col xs={12}><BomCostPanel bom={doc} /></Col>}
      </Row>

      <BomModal show={editModal.open} onHide={editModal.hide} companyId={company || doc.company} bomId={doc.id}
        onSaved={() => { editModal.hide(); load() }} />
      <ActionConfirmModal show={Boolean(step)} onHide={() => setStep(null)} onConfirm={run} actionName={step ? STEPS[step].label : ''}
        variant={step ? STEPS[step].variant : 'primary'} icon={step ? STEPS[step].icon : undefined} message={step ? STEPS[step].message : ''}
        itemName={`${doc.code} v${doc.version}`} submitting={busy} />
    </PageAccessGuard>
  )
}

export default BomDetailPage
