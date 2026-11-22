'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { Alert, Card, CardBody, Col, Row } from 'react-bootstrap'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import AppButton from '@/components/ui/AppButton'
import KpiTile from '@/components/ui/KpiTile'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard'
import { ReasonModal } from '@/components/sales/DocumentParts'
import TrueUpLinesTable from '@/components/production/TrueUpLinesTable'
import { overheadTrueUpApi } from '@/components/production/productionApi'
import { ABSORPTION_KINDS, TRUE_UP_STATUSES, absorptionTone, labelOf, money } from '@/components/production/productionHelpers'
import useModulePermissions from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'

const ACTIONS = ['view', 'update', 'submit', 'cancel', 'audit-view']

const STEPS = {
  recompute: { label: 'Recompute', variant: 'info', icon: 'solar:refresh-broken', message: 'Re-read the plant spend and absorption for the period?', run: (id) => overheadTrueUpApi.action(id, 'recompute') },
  submit: { label: 'Submit for Approval', variant: 'success', icon: 'solar:check-circle-broken', message: 'The figures are recomputed, then sent to the approvers. On approval the gap is posted to overhead variance at the period end.', run: (id) => overheadTrueUpApi.submit(id) },
}

const OverheadTrueUpDetailPage = () => {
  const { id } = useParams()
  const router = useRouter()
  const company = useSearchParams().get('company') || ''
  const { loading: permissionsLoading, can } = useModulePermissions('production-overhead', ACTIONS)
  const [doc, setDoc] = useState(null)
  const [loading, setLoading] = useState(true)
  const [step, setStep] = useState(null)
  const [cancelling, setCancelling] = useState(false)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      setDoc((await overheadTrueUpApi.detail(id))?.data || null)
    } catch (err) {
      showToast(err.message || 'Failed to load the true-up', 'danger')
    } finally {
      setLoading(false)
    }
  }, [id])
  useEffect(() => { load() }, [load])

  const run = async () => {
    setBusy(true)
    try {
      const res = await STEPS[step].run(id)
      showToast(res?.message || 'Done', 'success')
      setStep(null)
      load()
    } catch (err) {
      showToast(err.message || 'Action failed', 'danger')
    } finally {
      setBusy(false)
    }
  }

  const cancel = async ({ reason }) => {
    try {
      const res = await overheadTrueUpApi.action(id, 'cancel', { reason })
      showToast(res?.message || 'Cancelled', 'success')
      setCancelling(false)
      load()
    } catch (err) {
      showToast(err.message || 'Cancel failed', 'danger')
    }
  }

  if (permissionsLoading || loading) return <LoadingComponent subName="Production Management" title="Overhead True-up" message="Loading..." />
  if (!doc) return <div className="p-4 text-muted">True-up not found.</div>

  const buttons = [doc.is_editable && can.update && 'recompute', doc.is_editable && can.submit && 'submit'].filter(Boolean)
  const cancellable = ['DRAFT', 'REJECTED', 'POSTED'].includes(doc.status) && can.cancel
  const drift = Number(doc.drift || 0)
  const tone = absorptionTone(doc.total_variance)

  return (
    <PageAccessGuard featureName="production-overhead" requiredAction="view">
      <PageTitle title="Overhead True-up" subName="Production Management" />
      <DetailsPageHeader
        record={{ id: doc.id, status: doc.status, status_display: labelOf(TRUE_UP_STATUSES, doc.status) }}
        can={{ update: can.update, auditView: can.auditView }}
        modelName="Overhead True-up"
        title={<span className="font-monospace">{doc.run_no}</span>}
        subTitle={`${doc.period_name} · ${doc.date_from} → ${doc.date_to}`}
        onBack={() => router.push(`/production-management/overhead-true-up?company=${company || doc.company}`)}
        actions={['history']}
        canHistory={can.auditView}
        showDelete={false}
        historyFetchData={() => overheadTrueUpApi.history(id)}
        historyModelName={`Overhead true-up ${doc.run_no}`}
        signatory_details={doc.signatory_details ?? {}}
        signatory_history={doc.signatory_history ?? {}}
        signatoryModelName="overheadtrueuprun"
        signatoryObjectId={doc.id}
        signatoryStatus={doc.status}
        onSignatorySuccess={load}
        extraActions={
          <>
            {cancellable && (
              <AppButton variant="soft-danger" size="sm" icon="solar:close-circle-broken" onClick={() => setCancelling(true)}><span>Cancel True-up</span></AppButton>
            )}
            {buttons.map((key) => (
              <AppButton key={key} variant={`soft-${STEPS[key].variant}`} size="sm" icon={STEPS[key].icon} onClick={() => setStep(key)}>
                <span>{STEPS[key].label}</span>
              </AppButton>
            ))}
          </>
        }
      />

      {Math.abs(drift) >= 0.005 && (
        <Alert variant="warning" className="fs-13">
          The ledger has moved by <strong>{money(drift)}</strong> since these figures were computed.
          {doc.is_editable ? ' Recompute before submitting.' : ' The approvers are seeing the figures below.'}
        </Alert>
      )}
      {doc.not_configured?.length > 0 && (
        <Alert variant="info" className="fs-13">
          {doc.not_configured.map((k) => labelOf(ABSORPTION_KINDS, k)).join(', ')} absorbed this period but has no spend accounts in Production
          Configuration, so it is not trued-up.
        </Alert>
      )}

      <Row className="g-3 mb-3">
        <Col sm={6} xl={3}><KpiTile label="Actual Spend" value={money(doc.total_actual)} icon="solar:wallet-money-broken" variant="primary" /></Col>
        <Col sm={6} xl={3}><KpiTile label="Absorbed" value={money(doc.total_absorbed)} icon="solar:layers-broken" variant="info" /></Col>
        <Col sm={6} xl={3}><KpiTile label="Gap" value={money(doc.total_variance)} sub={tone.label} icon="solar:scale-broken" variant={Number(doc.total_variance) > 0 ? 'danger' : 'success'} /></Col>
        <Col sm={6} xl={3}><KpiTile label="Awaiting Posting" value={money(doc.pending_amount)} sub="counted, not yet posted" icon="solar:hourglass-broken" variant="warning" /></Col>
      </Row>

      <Row className="gy-3">
        <Col xs={12}>
          <DetailsCard title="True-up">
            <DetailsField label="Period" value={doc.period_name} xl={3} lg={6} />
            <DetailsField label="Computed" value={doc.computed_at ? new Date(doc.computed_at).toLocaleString() : '—'} xl={3} lg={6} />
            <DetailsField label="Voucher" xl={3} lg={6} value={doc.voucher
              ? <Link href={`/accounting/voucher-details/${doc.voucher.id}?company=${company || doc.company}`}>{doc.voucher.doc_no} <span className="text-muted fs-11">{doc.voucher.status.toLowerCase()}</span></Link>
              : '—'} />
            <DetailsField label="Posted" value={doc.posted_at ? new Date(doc.posted_at).toLocaleString() : '—'} xl={3} lg={6} />
            {doc.rejection_reason && <DetailsField label="Rejection Reason" value={doc.rejection_reason} xl={12} lg={12} />}
            {doc.cancel_reason && <DetailsField label="Cancel Reason" value={doc.cancel_reason} xl={12} lg={12} />}
            {doc.remarks && <DetailsField label="Remarks" value={doc.remarks} xl={12} lg={12} />}
          </DetailsCard>
        </Col>
        <Col xs={12}>
          <Card className="border-0 shadow-sm">
            <CardBody className="p-3">
              <h6 className="fw-bold mb-2">Plant Cost Centers ({doc.lines.length})</h6>
              <TrueUpLinesTable lines={doc.lines} />
              <div className="text-muted fs-12 mt-2">
                Each gap posts on its own cost center: under-absorbed Dr overhead variance / Cr the absorbed account, over-absorbed the reverse,
                so every plant cost center nets to nil for the period. Click a row to see the spend accounts behind it.
              </div>
            </CardBody>
          </Card>
        </Col>
      </Row>

      <ActionConfirmModal show={Boolean(step)} onHide={() => setStep(null)} onConfirm={run} actionName={step ? STEPS[step].label : ''}
        variant={step ? STEPS[step].variant : 'primary'} icon={step ? STEPS[step].icon : undefined} message={step ? STEPS[step].message : ''}
        itemName={doc.run_no} submitting={busy} />
      <ReasonModal show={cancelling} onHide={() => setCancelling(false)} onSubmit={cancel} title="Cancel True-up"
        message={doc.status === 'POSTED' ? 'The posted voucher is reversed and the period can be trued-up again.' : 'The draft is set aside; the period can be trued-up again.'}
        submitLabel="Cancel It" variant="danger" />
    </PageAccessGuard>
  )
}

export default OverheadTrueUpDetailPage
