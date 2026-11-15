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
import WorkCenterModal from '@/components/production/WorkCenterModal'
import RateModal from '@/components/production/RateModal'
import { workCenterApi } from '@/components/production/productionApi'
import { RATE_BASES, WORK_CENTER_KINDS, labelOf, money, rateTotal, weeklyHours } from '@/components/production/productionHelpers'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'

const ACTIONS = ['view', 'update', 'delete', 'audit-view']
const BASE = '/production-management/work-centers'

const WorkCenterDetailPage = () => {
  const { id } = useParams()
  const router = useRouter()
  const company = useSearchParams().get('company') || ''
  const { loading: permissionsLoading, can } = useModulePermissions('work-centers', ACTIONS)
  const [doc, setDoc] = useState(null)
  const [loading, setLoading] = useState(true)
  const [rate, setRate] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const [busy, setBusy] = useState(false)
  const editModal = useModal()
  const rateModal = useModal()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setDoc((await workCenterApi.detail(id))?.data || null)
    } catch (err) {
      showToast(err.message || 'Failed to load work center', 'danger')
    } finally {
      setLoading(false)
    }
  }, [id])
  useEffect(() => { load() }, [load])

  const run = async () => {
    setBusy(true)
    try {
      if (confirm.kind === 'delete') {
        await workCenterApi.remove(id)
        showToast('Work center deleted', 'success')
        router.push(`${BASE}?company=${company}`)
        return
      }
      const res = await workCenterApi.removeRate(id, confirm.rate.id)
      showToast(res?.message || 'Rate deleted', 'success')
      setDoc(res?.data || doc)
      setConfirm(null)
    } catch (err) {
      showToast(err.message || 'Action failed', 'danger')
    } finally {
      setBusy(false)
    }
  }

  if (permissionsLoading || loading) return <LoadingComponent subName="Production Management" title="Work Center" message="Loading..." />
  if (!doc) return <div className="p-4 text-muted">Work center not found.</div>

  const current = doc.current_rate
  const openRate = (row) => { setRate(row); rateModal.show() }

  return (
    <PageAccessGuard featureName="work-centers" requiredAction="view">
      <PageTitle title="Work Center Details" subName="Production Management" />
      <DetailsPageHeader
        record={{ id: doc.id, status: doc.is_active ? 'active' : 'inactive' }}
        can={{ update: can.update, auditView: can.auditView }}
        modelName="Work Center"
        title={<div className="d-flex align-items-center gap-2"><span className="font-monospace">{doc.code}</span><span>{doc.name}</span></div>}
        subTitle={labelOf(WORK_CENTER_KINDS, doc.kind)}
        onBack={() => router.push(`${BASE}?company=${company}`)}
        actions={['history']}
        canHistory={can.auditView}
        showDelete={false}
        historyFetchData={() => workCenterApi.history(id)}
        historyModelName={`Work Center: ${doc.code}`}
        extraActions={
          <>
            {can.delete && (
              <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" onClick={() => setConfirm({ kind: 'delete' })}><span>Delete</span></AppButton>
            )}
            {can.update && (
              <AppButton variant="soft-warning" size="sm" icon="solar:pen-2-broken" onClick={editModal.show}><span>Edit</span></AppButton>
            )}
          </>
        }
      />
      <Row className="gy-3">
        <Col lg={7}>
          <DetailsCard title="Work Center" className="h-100">
            <DetailsField label="Inside" value={doc.parent_name || '—'} xl={6} lg={6} />
            <DetailsField label="Cost Center" value={doc.cost_center_name} xl={6} lg={6} />
            <DetailsField label="Warehouse" value={doc.warehouse_name || '—'} xl={6} lg={6} />
            <DetailsField label="Capacity" value={doc.capacity_per_hour ? `${Number(doc.capacity_per_hour)} ${doc.capacity_uom_symbol || ''} / h` : '—'} xl={6} lg={6} />
            <DetailsField label="Hours per Day" value={Number(doc.hours_per_day)} xl={6} lg={6} />
            <DetailsField label="Working Days" xl={6} lg={6}
              value={`${doc.working_days_label || '—'} · ${weeklyHours(doc.hours_per_day, doc.working_days || [])} h / week`} />
            <DetailsField label="Status" value={<StatusBadge value={doc.is_active ? 'active' : 'inactive'} />} xl={6} lg={6} />
            {doc.remarks && <DetailsField label="Remarks" value={doc.remarks} xl={12} lg={12} />}
          </DetailsCard>
        </Col>
        <Col lg={5}>
          <DetailsCard title="Rate in Force Today" className="h-100">
            {current ? (
              <>
                <DetailsField label="Since" value={current.valid_from} xl={6} lg={6} />
                <DetailsField label="Charged" value={labelOf(RATE_BASES, current.rate_basis)} xl={6} lg={6} />
                <DetailsField label="Labour" value={money(current.labour_rate)} xl={4} lg={4} />
                <DetailsField label="Machine" value={money(current.machine_rate)} xl={4} lg={4} />
                <DetailsField label="Overhead" value={money(current.overhead_rate)} xl={4} lg={4} />
                <DetailsField label="Total" value={<span className="fw-bold">{money(rateTotal(current))}</span>} xl={12} lg={12} />
              </>
            ) : <div className="text-danger fs-13">No rate has started yet — operations here are costed at zero.</div>}
          </DetailsCard>
        </Col>
        <Col xs={12}>
          <Card className="border-0 shadow-sm">
            <CardBody className="p-3">
              <div className="d-flex align-items-center justify-content-between mb-2">
                <h6 className="fw-bold mb-0">Rates ({doc.rates.length})</h6>
                {can.update && <AppButton size="sm" variant="soft-primary" icon="solar:add-circle-broken" onClick={() => openRate(null)}>Add Rate</AppButton>}
              </div>
              <div className="table-responsive">
                <Table bordered hover size="sm" className="align-middle fs-13 mb-0">
                  <thead className="table-light">
                    <tr><th>Valid From</th><th>Charged</th><th className="text-end">Labour</th><th className="text-end">Machine</th><th className="text-end">Overhead</th><th className="text-end">Total</th><th>Remarks</th>{can.update && <th style={{ width: 90 }} />}</tr>
                  </thead>
                  <tbody>
                    {doc.rates.length === 0 && <tr><td colSpan={8} className="text-center text-muted">No rates yet.</td></tr>}
                    {doc.rates.map((r) => (
                      <tr key={r.id} className={current?.id === r.id ? 'table-active' : ''}>
                        <td>{r.valid_from}</td>
                        <td>{labelOf(RATE_BASES, r.rate_basis)}</td>
                        <td className="text-end font-monospace">{money(r.labour_rate)}</td>
                        <td className="text-end font-monospace">{money(r.machine_rate)}</td>
                        <td className="text-end font-monospace">{money(r.overhead_rate)}</td>
                        <td className="text-end font-monospace fw-semibold">{money(r.total_rate)}</td>
                        <td>{r.remarks}</td>
                        {can.update && (
                          <td className="text-center text-nowrap">
                            <AppButton size="sm" variant="link" className="text-danger p-0 me-2" icon="solar:trash-bin-minimalistic-broken" aria-label="Delete rate" onClick={() => setConfirm({ kind: 'rate', rate: r })} />
                            <AppButton size="sm" variant="link" className="p-0" icon="solar:pen-2-broken" aria-label="Edit rate" onClick={() => openRate(r)} />
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            </CardBody>
          </Card>
        </Col>
        <Col xs={12}>
          <DetailsCard title={`Used by Routings (${doc.operations.length})`}>
            {doc.operations.length === 0 ? <div className="text-muted fs-13">Not used by any routing yet.</div> : (
              <Table size="sm" className="fs-13 mb-0">
                <tbody>
                  {doc.operations.map((op) => (
                    <tr key={`${op.routing}-${op.sequence}`} className="cursor-pointer" onClick={() => router.push(`/production-management/routings/${op.routing}?company=${company}`)}>
                      <td className="font-monospace">{op.routing_code}</td><td>{op.routing_name}</td><td>{op.sequence} · {op.name}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </DetailsCard>
        </Col>
      </Row>

      <WorkCenterModal show={editModal.open} onHide={editModal.hide} companyId={company || doc.company} workCenterId={doc.id}
        onSaved={() => { editModal.hide(); load() }} />
      <RateModal show={rateModal.open} onHide={rateModal.hide} workCenterId={doc.id} rate={rate}
        onSaved={(data) => { rateModal.hide(); if (data) setDoc(data); else load() }} />
      <ActionConfirmModal show={Boolean(confirm)} onHide={() => setConfirm(null)} onConfirm={run}
        actionName={confirm?.kind === 'delete' ? 'Delete' : 'Delete Rate'} variant="danger" icon="solar:trash-bin-trash-broken"
        message={confirm?.kind === 'delete' ? 'Delete this work center? One that a routing uses cannot be deleted — deactivate it instead.' : `Delete the rate from ${confirm?.rate?.valid_from}?`}
        itemName={doc.code} submitting={busy} />
    </PageAccessGuard>
  )
}

export default WorkCenterDetailPage
