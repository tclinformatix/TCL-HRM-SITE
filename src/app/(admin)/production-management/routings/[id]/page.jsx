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
import RoutingModal from '@/components/production/RoutingModal'
import { routingApi } from '@/components/production/productionApi'
import { BOM_STATUSES, labelOf } from '@/components/production/productionHelpers'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'

const ACTIONS = ['view', 'create', 'update', 'delete', 'audit-view']
const BASE = '/production-management/routings'
const STEPS = {
  delete: { label: 'Delete', variant: 'danger', icon: 'solar:trash-bin-trash-broken', message: 'Delete this routing? One that a BOM uses cannot be deleted.' },
  copy: { label: 'Copy', variant: 'primary', icon: 'solar:copy-broken', message: 'Copy this routing into a new, editable one?' },
}

const RoutingDetailPage = () => {
  const { id } = useParams()
  const router = useRouter()
  const company = useSearchParams().get('company') || ''
  const { loading: permissionsLoading, can } = useModulePermissions('routings', ACTIONS)
  const [doc, setDoc] = useState(null)
  const [loading, setLoading] = useState(true)
  const [step, setStep] = useState(null)
  const [busy, setBusy] = useState(false)
  const editModal = useModal()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setDoc((await routingApi.detail(id))?.data || null)
    } catch (err) {
      showToast(err.message || 'Failed to load routing', 'danger')
    } finally {
      setLoading(false)
    }
  }, [id])
  useEffect(() => { load() }, [load])

  const run = async () => {
    setBusy(true)
    try {
      if (step === 'delete') {
        await routingApi.remove(id)
        showToast('Routing deleted', 'success')
        router.push(`${BASE}?company=${company}`)
        return
      }
      const res = await routingApi.action(id, 'copy')
      showToast(res?.message || 'Copied', 'success')
      setStep(null)
      router.push(`${BASE}/${res.data.id}?company=${company}`)
    } catch (err) {
      showToast(err.message || 'Action failed', 'danger')
    } finally {
      setBusy(false)
    }
  }

  if (permissionsLoading || loading) return <LoadingComponent subName="Production Management" title="Routing" message="Loading..." />
  if (!doc) return <div className="p-4 text-muted">Routing not found.</div>

  const buttons = [can.delete && !doc.boms.length && 'delete', can.create && 'copy'].filter(Boolean)
  const totals = doc.operations.reduce((t, o) => ({ setup: t.setup + Number(o.setup_hours), run: t.run + Number(o.run_hours_per_unit) }), { setup: 0, run: 0 })

  return (
    <PageAccessGuard featureName="routings" requiredAction="view">
      <PageTitle title="Routing Details" subName="Production Management" />
      <DetailsPageHeader
        record={{ id: doc.id, status: doc.is_active ? 'active' : 'inactive' }}
        can={{ update: can.update, auditView: can.auditView }}
        modelName="Routing"
        title={<div className="d-flex align-items-center gap-2"><span className="font-monospace">{doc.code}</span><span>{doc.name}</span></div>}
        subTitle={doc.item_name || 'Any producible item'}
        onBack={() => router.push(`${BASE}?company=${company}`)}
        actions={['history']}
        canHistory={can.auditView}
        showDelete={false}
        historyFetchData={() => routingApi.history(id)}
        historyModelName={`Routing: ${doc.code}`}
        extraActions={
          <>
            {buttons.map((key) => (
              <AppButton key={key} variant={`soft-${STEPS[key].variant}`} size="sm" icon={STEPS[key].icon} onClick={() => setStep(key)}><span>{STEPS[key].label}</span></AppButton>
            ))}
            {can.update && (
              <AppButton variant="soft-warning" size="sm" icon="solar:pen-2-broken" onClick={editModal.show}><span>Edit</span></AppButton>
            )}
          </>
        }
      />
      <Row className="gy-3">
        <Col lg={7}>
          <DetailsCard title="Routing" className="h-100">
            <DetailsField label="For Item" value={doc.item_name || 'Any producible item'} xl={6} lg={6} />
            <DetailsField label="Status" value={<StatusBadge value={doc.is_active ? 'active' : 'inactive'} />} xl={6} lg={6} />
            <DetailsField label="Setup Hours (total)" value={totals.setup} xl={6} lg={6} />
            <DetailsField label="Run Hours per Unit (total)" value={totals.run} xl={6} lg={6} />
            {doc.in_use && <DetailsField label="Locked" value="Used by an approved or pending BOM — copy it to change operations." xl={12} lg={12} />}
            {doc.remarks && <DetailsField label="Remarks" value={doc.remarks} xl={12} lg={12} />}
          </DetailsCard>
        </Col>
        <Col lg={5}>
          <DetailsCard title={`Used by BOMs (${doc.boms.length})`} className="h-100">
            {doc.boms.length === 0 ? <div className="text-muted fs-13">No BOM uses this routing yet.</div> : (
              <Table size="sm" className="fs-13 mb-0">
                <tbody>
                  {doc.boms.map((b) => (
                    <tr key={b.id} className="cursor-pointer" onClick={() => router.push(`/production-management/bom/${b.id}?company=${company}`)}>
                      <td className="font-monospace">{b.code} v{b.version}</td><td>{b.name}</td>
                      <td className="text-end"><StatusBadge value={b.status} status_display={labelOf(BOM_STATUSES, b.status)} /></td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </DetailsCard>
        </Col>
        <Col xs={12}>
          <Card className="border-0 shadow-sm">
            <CardBody className="p-3">
              <h6 className="fw-bold mb-2">Operations ({doc.operations.length})</h6>
              <div className="table-responsive">
                <Table bordered hover size="sm" className="align-middle fs-13 mb-0">
                  <thead className="table-light"><tr><th>Seq.</th><th>Operation</th><th>Work Center</th><th className="text-end">Setup h</th><th className="text-end">Run h / unit</th><th className="text-center">Milestone</th></tr></thead>
                  <tbody>
                    {doc.operations.map((o) => (
                      <tr key={o.id}>
                        <td className="font-monospace">{o.sequence}</td>
                        <td>{o.name}</td>
                        <td><span className="fw-semibold">{o.work_center_name}</span> <span className="text-muted fs-11">{o.work_center_code}</span></td>
                        <td className="text-end font-monospace">{Number(o.setup_hours)}</td>
                        <td className="text-end font-monospace">{Number(o.run_hours_per_unit)}</td>
                        <td className="text-center">{o.is_milestone ? 'Yes' : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            </CardBody>
          </Card>
        </Col>
      </Row>

      <RoutingModal show={editModal.open} onHide={editModal.hide} companyId={company || doc.company} routingId={doc.id}
        onSaved={() => { editModal.hide(); load() }} />
      <ActionConfirmModal show={Boolean(step)} onHide={() => setStep(null)} onConfirm={run} actionName={step ? STEPS[step].label : ''}
        variant={step ? STEPS[step].variant : 'primary'} icon={step ? STEPS[step].icon : undefined} message={step ? STEPS[step].message : ''}
        itemName={doc.code} submitting={busy} />
    </PageAccessGuard>
  )
}

export default RoutingDetailPage
