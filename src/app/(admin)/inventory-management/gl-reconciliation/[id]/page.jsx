'use client'

import useUtilsOptions from '@/hooks/useUtilsOptions'
import { Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { Card, CardBody, Row, Col, Badge, Button, Alert, Modal, Form } from 'react-bootstrap'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModalActions from '@/components/modals/ModalActions'
import LoadingComponent from '@/components/ui/LoadingComponent'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import useModulePermissions from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'
import { glReconciliationApi } from '../utils/glReconciliationApi'
import ThreeWayBridge from '../components/ThreeWayBridge'
import VarianceWaterfall from '../components/VarianceWaterfall'
import RouteLineModal from '../components/RouteLineModal'
import { bucketMeta, fmtMoney, isMaterial, STATUS_VARIANT } from '../components/reconHelpers'

const FEATURE = 'inventory-gl-reconciliation'

/**
 * Rebuild the flat line list the API returns into the bucket shape the waterfall
 * renders. The backend stores one summary line per bucket plus one line per drilled
 * document; the summary carries the bucket total, the rest are its detail.
 */
const toBuckets = (lines = []) => {
  const byBucket = new Map()
  lines.forEach((line) => {
    const key = line.bucket
    if (!byBucket.has(key)) {
      byBucket.set(key, {
        bucket: key,
        label: line.bucket_display || key,
        amount: 0,
        count: 0,
        lines: [],
        truncated: false,
        is_diagnostic: bucketMeta(key).leg !== 'B',
        is_residual: key === 'RESIDUAL',
        note: '',
      })
    }
    const bucket = byBucket.get(key)
    if (line.detail?.is_summary) {
      bucket.amount = Number(line.amount || 0)
      bucket.count = line.detail.count || 0
      bucket.truncated = !!line.detail.truncated
      bucket.note = line.detail.note || ''
      bucket.is_diagnostic = !!line.detail.is_diagnostic || bucket.is_diagnostic
    } else {
      bucket.lines.push({ ...(line.detail || {}), id: line.id, amount: line.amount })
    }
  })
  return Array.from(byBucket.values())
}

const ReasonModal = ({ show, onHide, title, label, confirmLabel, variant, onConfirm }) => {
  const [reason, setReason] = useState('')
  useEffect(() => {
    if (!show) setReason('')
  }, [show])
  return (
    <Modal show={show} onHide={onHide} centered>
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-bold">{title}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <Form.Label className="fs-13 fw-semibold">{label}</Form.Label>
        <Form.Control as="textarea" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
      </Modal.Body>
      <Modal.Footer>
        <ModalActions
          onCancel={onHide}
          primaryType="button"
          primaryLabel={confirmLabel}
          primaryVariant={variant}
          primaryDisabled={!reason.trim()}
          onPrimarySubmit={() => {
            onConfirm(reason)
            onHide()
          }}
        />
      </Modal.Footer>
    </Modal>
  )
}

const Figure = ({ label, value, tone = 'dark', hint }) => (
  <div>
    <span className="text-muted fs-11 text-uppercase fw-bold" style={{ letterSpacing: '0.05em' }}>
      {label}
    </span>
    <div className={`fs-18 fw-bold font-monospace text-${tone}`} style={{ fontFamily: 'Outfit, sans-serif' }}>
      {fmtMoney(value)}
    </div>
    {hint && <small className="text-muted fs-11">{hint}</small>}
  </div>
)

const ReconciliationDetail = () => {
  const { id } = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const company = searchParams.get('company') || ''
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE, ['view', 'create', 'update', 'approve'])

  const [recon, setRecon] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [routeBucket, setRouteBucket] = useState(null)
  const [modal, setModal] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await glReconciliationApi.getDetails(id)
      setRecon(res?.data || null)
    } catch (e) {
      showToast(e.message || 'Failed to load the reconciliation.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    load()
  }, [load])
  const warehouseField = useUtilsOptions(glReconciliationApi.getUtils, 'warehouses', {
    params: { company_id: company },
    enabled: !!company,
    labelKey: (w) => (w.code ? `${w.code} - ${w.name}` : w.name),
  })
  const costCenterField = useUtilsOptions(glReconciliationApi.getUtils, 'cost_centers', {
    params: { company_id: company },
    enabled: !!company,
    labelKey: 'cost_center_name',
    searchParam: 'cost_center_search',
  })

  const act = useCallback(
    async (fn, successMessage) => {
      setBusy(true)
      try {
        await fn()
        showToast(successMessage, 'success')
        await load()
      } catch (e) {
        showToast(e.message || 'Action failed.', 'danger')
      } finally {
        setBusy(false)
      }
    },
    [load],
  )

  const buckets = useMemo(() => toBuckets(recon?.lines), [recon])
  const figures = useMemo(
    () =>
      recon && {
        ledger_value: recon.ledger_value,
        balance_value: recon.balance_value,
        gl_value: recon.gl_value,
        gross_variance: recon.gross_variance,
        subledger_drift: recon.subledger_drift,
        residual_variance: recon.residual_variance,
        is_current: true,
      },
    [recon],
  )

  const routeLines = useMemo(
    () =>
      (routeBucket?.lines || []).map((l) => ({
        id: l.id,
        amount: l.amount,
        description: l.item_name || l.voucher_no || l.account_name || l.stock_status || 'Reconciling item',
        warehouse: l.warehouse_id,
      })),
    [routeBucket],
  )

  if (permissionsLoading || loading) {
    return <LoadingComponent subName="Inventory Management" title="Inventory GL Reconciliation" message="Loading…" />
  }
  if (!recon) {
    return <div className="text-center py-5 text-muted">Reconciliation not found.</div>
  }

  const blockedFromSignoff = isMaterial(recon.residual_variance) || isMaterial(recon.subledger_drift)
  const canSignOff = !blockedFromSignoff || !!recon.override_reason

  return (
    <PageAccessGuard featureName={FEATURE} requiredAction="view">
      <PageTitle title={`Reconciliation ${recon.reconciliation_no}`} />

      <div className="d-flex flex-column gap-3">
        {/* Header */}
        <Card className="border shadow-sm rounded-4">
          <CardBody className="p-3 p-md-4">
            <div className="d-flex align-items-start justify-content-between flex-wrap gap-3">
              <div>
                <div className="d-flex align-items-center gap-2 mb-1">
                  <Button
                    variant="soft-secondary"
                    size="sm"
                    className="rounded-3"
                    onClick={() => router.push(`/inventory-management/gl-reconciliation?company=${company}&tab=reconciliations`)}>
                    <IconifyIcon icon="solar:arrow-left-broken" className="fs-16" />
                  </Button>
                  <h4 className="mb-0 fw-bold text-dark font-monospace" style={{ fontFamily: 'Outfit, sans-serif' }}>
                    {recon.reconciliation_no}
                  </h4>
                  <Badge bg={STATUS_VARIANT[recon.status] || 'secondary'} className="fw-bold">
                    {recon.status_display}
                  </Badge>
                </div>
                <small className="text-muted">
                  {recon.company_name} · {recon.period_name} · as at {new Date(recon.as_of_date).toLocaleDateString('en-GB')}
                  {recon.last_run_at && ` · last run ${new Date(recon.last_run_at).toLocaleString('en-GB')}`}
                </small>
              </div>

              <div className="d-flex gap-2 flex-wrap">
                {recon.is_editable && can.update && (
                  <Button
                    variant="soft-secondary"
                    className="rounded-3"
                    disabled={busy}
                    onClick={() => act(() => glReconciliationApi.run(recon.id), 'Re-run complete.')}>
                    <IconifyIcon icon="solar:refresh-broken" className="fs-16 me-1" /> Re-run
                  </Button>
                )}
                {recon.is_editable && can.update && (
                  <Button
                    variant="primary"
                    className="rounded-3"
                    disabled={busy || !canSignOff}
                    title={canSignOff ? undefined : 'Record an override reason first'}
                    onClick={() => act(() => glReconciliationApi.submit(recon.id), 'Submitted for approval.')}>
                    Submit for approval
                  </Button>
                )}
                {recon.status === 'PENDING_APPROVAL' && can.approve && (
                  <>
                    <Button variant="soft-danger" className="rounded-3" disabled={busy} onClick={() => setModal('reject')}>
                      Reject
                    </Button>
                    <Button
                      variant="success"
                      className="rounded-3"
                      disabled={busy}
                      onClick={() => act(() => glReconciliationApi.approve(recon.id), 'Reconciliation closed.')}>
                      Approve &amp; close
                    </Button>
                  </>
                )}
                {recon.status === 'CLOSED' && can.approve && (
                  <Button variant="soft-primary" className="rounded-3" disabled={busy} onClick={() => setModal('reopen')}>
                    <IconifyIcon icon="solar:lock-unlocked-broken" className="fs-16 me-1" /> Reopen
                  </Button>
                )}
              </div>
            </div>

            <Row className="g-3 mt-2 pt-3 border-top">
              <Col xs={6} md={3}>
                <Figure label="Gross variance" value={recon.gross_variance} tone="secondary" hint="Ledger − GL" />
              </Col>
              <Col xs={6} md={3}>
                <Figure label="Explained" value={recon.explained_total} tone="info" hint="Attributed to a named cause" />
              </Col>
              <Col xs={6} md={3}>
                <Figure
                  label="Unexplained"
                  value={recon.residual_variance}
                  tone={isMaterial(recon.residual_variance) ? 'danger' : 'success'}
                  hint="Must be zero to sign off"
                />
              </Col>
              <Col xs={6} md={3}>
                <Figure
                  label="Subledger drift"
                  value={recon.subledger_drift}
                  tone={isMaterial(recon.subledger_drift) ? 'danger' : 'success'}
                  hint="Ledger − balance cache"
                />
              </Col>
            </Row>
          </CardBody>
        </Card>

        {/* Sign-off guard */}
        {blockedFromSignoff && (
          <Alert variant={recon.override_reason ? 'soft-warning' : 'soft-danger'} className="border-0">
            <div className="d-flex align-items-start justify-content-between gap-3 flex-wrap">
              <div className="d-flex gap-2">
                <IconifyIcon icon="solar:danger-triangle-bold" className="fs-20 flex-shrink-0 mt-1" />
                <div>
                  <div className="fw-bold fs-13">{recon.override_reason ? 'Signing off with an accepted variance' : 'Sign-off is blocked'}</div>
                  <div className="fs-12">
                    {recon.override_reason
                      ? recon.override_reason
                      : 'Route the findings below to correcting documents and re-run, or record why ' +
                        'the variance is being accepted. The reason is stored on this reconciliation ' +
                        'so an auditor reads it next to the number it excuses.'}
                  </div>
                </div>
              </div>
              {recon.is_editable && can.update && (
                <Button variant="soft-secondary" size="sm" className="rounded-3 flex-shrink-0" onClick={() => setModal('override')}>
                  {recon.override_reason ? 'Edit reason' : 'Record override reason'}
                </Button>
              )}
            </div>
          </Alert>
        )}

        <ThreeWayBridge figures={figures} />

        <VarianceWaterfall
          buckets={buckets}
          figures={figures}
          canRoute={recon.is_editable && can.update}
          onRoute={setRouteBucket}
          companyId={company || recon.company}
        />

        {/* Remediation trail */}
        {(recon.actions || []).length > 0 && (
          <Card className="border shadow-none rounded-4">
            <CardBody className="p-3 p-md-4">
              <h5 className="fw-bold text-dark mb-1" style={{ fontFamily: 'Outfit, sans-serif' }}>
                Corrections raised
              </h5>
              <small className="text-muted d-block mb-3">
                Every fix goes through a real, approvable document — this reconciliation only records that it prompted them.
              </small>
              {recon.actions.map((a) => (
                <div key={a.id} className="d-flex align-items-center justify-content-between py-2 border-bottom">
                  <div>
                    <Badge bg="soft-primary" text="primary" className="me-2">
                      {a.document_type_display}
                    </Badge>
                    <span className="font-monospace fs-13">{a.document_reference || '—'}</span>
                    {a.notes && <div className="text-muted fs-11 mt-1">{a.notes}</div>}
                  </div>
                  <span className="font-monospace fs-13 text-secondary">{fmtMoney(a.amount)}</span>
                </div>
              ))}
            </CardBody>
          </Card>
        )}
      </div>

      <RouteLineModal
        show={!!routeBucket}
        onHide={() => setRouteBucket(null)}
        reconciliation={recon}
        bucket={routeBucket}
        lines={routeLines}
        warehouses={warehouseField.options}
        warehouseDropdown={warehouseField.dropdownProps}
        costCenters={costCenterField.options}
        costCenterDropdown={costCenterField.dropdownProps}
        onRouted={load}
      />

      <ReasonModal
        show={modal === 'reject'}
        onHide={() => setModal(null)}
        title="Reject reconciliation"
        label="Why is this being rejected?"
        confirmLabel="Reject"
        variant="danger"
        onConfirm={(reason) => act(() => glReconciliationApi.reject(recon.id, reason), 'Rejected.')}
      />
      <ReasonModal
        show={modal === 'reopen'}
        onHide={() => setModal(null)}
        title="Reopen reconciliation"
        label="Why is this being reopened?"
        confirmLabel="Reopen"
        variant="primary"
        onConfirm={(reason) => act(() => glReconciliationApi.reopen(recon.id, reason), 'Reopened.')}
      />
      <ReasonModal
        show={modal === 'override'}
        onHide={() => setModal(null)}
        title="Accept the variance"
        label="Why is this variance being accepted?"
        confirmLabel="Record"
        variant="warning"
        onConfirm={(reason) => act(() => glReconciliationApi.setOverride(recon.id, reason), 'Override recorded.')}
      />
    </PageAccessGuard>
  )
}

const ReconciliationDetailWrapper = () => (
  <Suspense fallback={<LoadingComponent subName="Inventory Management" title="Inventory GL Reconciliation" message="Loading…" />}>
    <ReconciliationDetail />
  </Suspense>
)

export default ReconciliationDetailWrapper
