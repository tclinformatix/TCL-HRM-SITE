'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Alert, Card, CardBody, Col, Row } from 'react-bootstrap';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import {
  AppBadge,
  AppButton,
  CrudModal,
  IconifyIcon,
  PageTitle,
  RHFTextarea,
  showToast,
  useFeaturePermissions,
  zodResolver,
} from '@/core';
import AccessDeniedView from '@/components/guards/AccessDeniedView';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { glReconciliationApi } from '../utils/glReconciliationApi';
import { GL_RECONCILIATION_CONFIG } from '../config/module.config';
import { GL_RECON_OVERRIDE_SCHEMA, GL_RECON_REASON_SCHEMA } from '../config/form.config';
import ThreeWayBridge from '../components/ThreeWayBridge';
import VarianceWaterfall from '../components/VarianceWaterfall';
import RouteLineModal from '../components/RouteLineModal';
import { bucketMeta, fmtMoney, isMaterial, STATUS_VARIANT } from '../components/reconHelpers';

const toBuckets = (lines = []) => {
  const byBucket = new Map();
  lines.forEach((line) => {
    const key = line.bucket;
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
      });
    }
    const bucket = byBucket.get(key);
    if (line.detail?.is_summary) {
      bucket.amount = Number(line.amount || 0);
      bucket.count = line.detail.count || 0;
      bucket.truncated = Boolean(line.detail.truncated);
      bucket.note = line.detail.note || '';
      bucket.is_diagnostic = Boolean(line.detail.is_diagnostic) || bucket.is_diagnostic;
    } else {
      bucket.lines.push({ ...(line.detail || {}), id: line.id, amount: line.amount });
    }
  });
  return Array.from(byBucket.values());
};

function ReasonModal({
  show,
  onHide,
  title,
  label,
  confirmLabel,
  variant,
  isOverride = false,
  onConfirm,
  submitting = false,
}) {
  const fieldName = isOverride ? 'override_reason' : 'reason';
  const schema = isOverride ? GL_RECON_OVERRIDE_SCHEMA : GL_RECON_REASON_SCHEMA;

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: { [fieldName]: '' },
  });

  useEffect(() => {
    if (show) {
      form.reset({ [fieldName]: '' });
    }
  }, [show, fieldName, form]);

  return (
    <CrudModal
      show={show}
      onHide={() => !submitting && onHide?.()}
      title={title}
      size="md"
      form={form}
      onSubmit={async (values) => {
        await onConfirm?.(values[fieldName]);
        onHide?.();
      }}
      submitting={submitting}
      submitVariant={variant}
      submitLabel={confirmLabel}
    >
      <RHFTextarea name={fieldName} label={label} required rows={3} />
    </CrudModal>
  );
}

const Figure = ({ label, value, tone = 'dark', hint }) => (
  <div>
    <span className="text-muted fs-11 text-uppercase fw-bold" style={{ letterSpacing: '0.05em' }}>
      {label}
    </span>
    <div
      className={`fs-18 fw-bold font-monospace text-${tone}`}
      style={{ fontFamily: 'Outfit, sans-serif' }}
    >
      {fmtMoney(value)}
    </div>
    {hint && <small className="text-muted fs-11">{hint}</small>}
  </div>
);

function ReconciliationDetail() {
  const { id } = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const company = searchParams.get('company_id') || searchParams.get('company') || '';
  const { loading: permissionsLoading, can } = useFeaturePermissions(GL_RECONCILIATION_CONFIG, [
    'view',
    'create',
    'update',
    'approve',
  ]);

  const [busy, setBusy] = useState(false);
  const [routeBucket, setRouteBucket] = useState(null);
  const [modal, setModal] = useState(null);

  const { data: detailResponse, isLoading } = useQuery({
    queryKey: ['gl-reconciliation-detail', id],
    queryFn: () => glReconciliationApi.getDetails(id),
    enabled: Boolean(id && can?.view),
  });

  const recon = detailResponse?.data || null;

  const reloadDetail = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ['gl-reconciliation-detail', id] });
  }, [queryClient, id]);

  const act = useCallback(
    async (fn, successMessage) => {
      setBusy(true);
      try {
        await fn();
        showToast(successMessage, 'success');
        await reloadDetail();
      } catch (e) {
        showToast(e?.message || 'Action failed.', 'danger');
      } finally {
        setBusy(false);
      }
    },
    [reloadDetail]
  );

  const buckets = useMemo(() => toBuckets(recon?.lines), [recon]);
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
    [recon]
  );

  const routeLines = useMemo(
    () =>
      (routeBucket?.lines || []).map((l) => ({
        id: l.id,
        amount: l.amount,
        description:
          l.item_name || l.voucher_no || l.account_name || l.stock_status || 'Reconciling item',
        warehouse: l.warehouse_id,
      })),
    [routeBucket]
  );

  if (permissionsLoading || isLoading) {
    return (
      <LoadingComponent
        subName="Inventory Management"
        title="Inventory GL Reconciliation"
        message="Loading…"
      />
    );
  }

  if (!can?.view) {
    return <AccessDeniedView featureName="Inventory GL Reconciliation" card />;
  }

  if (!recon) {
    return <div className="text-center py-5 text-muted">Reconciliation not found.</div>;
  }

  const blockedFromSignoff =
    isMaterial(recon.residual_variance) || isMaterial(recon.subledger_drift);
  const canSignOff = !blockedFromSignoff || Boolean(recon.override_reason);
  const effectiveCompany = company || recon.company || '';

  return (
    <>
      <PageTitle title={`Reconciliation ${recon.reconciliation_no}`} />

      <div className="d-flex flex-column gap-3">
        <Card className="border shadow-sm rounded-4">
          <CardBody className="p-3 p-md-4">
            <div className="d-flex align-items-start justify-content-between flex-wrap gap-3">
              <div>
                <div className="d-flex align-items-center gap-2 mb-1">
                  <AppButton
                    variant="soft-secondary"
                    size="sm"
                    className="rounded-3"
                    onClick={() =>
                      router.push(
                        `/inventory-management/gl-reconciliation?company_id=${encodeURIComponent(
                          effectiveCompany
                        )}&tab=reconciliations`
                      )
                    }
                  >
                    <IconifyIcon icon="solar:arrow-left-broken" className="fs-16" />
                  </AppButton>
                  <h4
                    className="mb-0 fw-bold text-dark font-monospace"
                    style={{ fontFamily: 'Outfit, sans-serif' }}
                  >
                    {recon.reconciliation_no}
                  </h4>
                  <AppBadge variant={STATUS_VARIANT[recon.status] || 'secondary'} size="sm">
                    {recon.status_display}
                  </AppBadge>
                </div>
                <small className="text-muted">
                  {recon.company_name} · {recon.period_name} · as at{' '}
                  {new Date(recon.as_of_date).toLocaleDateString('en-GB')}
                  {recon.last_run_at &&
                    ` · last run ${new Date(recon.last_run_at).toLocaleString('en-GB')}`}
                </small>
              </div>

              <div className="d-flex gap-2 flex-wrap">
                {recon.is_editable && can?.update && (
                  <AppButton
                    variant="soft-secondary"
                    className="rounded-3"
                    disabled={busy}
                    onClick={() => act(() => glReconciliationApi.run(recon.id), 'Re-run complete.')}
                  >
                    <IconifyIcon icon="solar:refresh-broken" className="fs-16 me-1" /> Re-run
                  </AppButton>
                )}
                {recon.is_editable && can?.update && (
                  <AppButton
                    variant="primary"
                    className="rounded-3"
                    disabled={busy || !canSignOff}
                    title={canSignOff ? undefined : 'Record an override reason first'}
                    onClick={() =>
                      act(() => glReconciliationApi.submit(recon.id), 'Submitted for approval.')
                    }
                  >
                    Submit for approval
                  </AppButton>
                )}
                {recon.status === 'PENDING_APPROVAL' && can?.approve && (
                  <>
                    <AppButton
                      variant="soft-danger"
                      className="rounded-3"
                      disabled={busy}
                      onClick={() => setModal('reject')}
                    >
                      Reject
                    </AppButton>
                    <AppButton
                      variant="success"
                      className="rounded-3"
                      disabled={busy}
                      onClick={() =>
                        act(() => glReconciliationApi.approve(recon.id), 'Reconciliation closed.')
                      }
                    >
                      Approve &amp; close
                    </AppButton>
                  </>
                )}
                {recon.status === 'CLOSED' && can?.approve && (
                  <AppButton
                    variant="soft-primary"
                    className="rounded-3"
                    disabled={busy}
                    onClick={() => setModal('reopen')}
                  >
                    <IconifyIcon icon="solar:lock-unlocked-broken" className="fs-16 me-1" /> Reopen
                  </AppButton>
                )}
              </div>
            </div>

            <Row className="g-3 mt-2 pt-3 border-top">
              <Col xs={6} md={3}>
                <Figure
                  label="Gross variance"
                  value={recon.gross_variance}
                  tone="secondary"
                  hint="Ledger − GL"
                />
              </Col>
              <Col xs={6} md={3}>
                <Figure
                  label="Explained"
                  value={recon.explained_total}
                  tone="info"
                  hint="Attributed to a named cause"
                />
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

        {blockedFromSignoff && (
          <Alert variant={recon.override_reason ? 'soft-warning' : 'soft-danger'} className="border-0">
            <div className="d-flex align-items-start justify-content-between gap-3 flex-wrap">
              <div className="d-flex gap-2">
                <IconifyIcon icon="solar:danger-triangle-bold" className="fs-20 flex-shrink-0 mt-1" />
                <div>
                  <div className="fw-bold fs-13">
                    {recon.override_reason
                      ? 'Signing off with an accepted variance'
                      : 'Sign-off is blocked'}
                  </div>
                  <div className="fs-12">
                    {recon.override_reason
                      ? recon.override_reason
                      : 'Route the findings below to correcting documents and re-run, or record why ' +
                        'the variance is being accepted. The reason is stored on this reconciliation ' +
                        'so an auditor reads it next to the number it excuses.'}
                  </div>
                </div>
              </div>
              {recon.is_editable && can?.update && (
                <AppButton
                  variant="soft-secondary"
                  size="sm"
                  className="rounded-3 flex-shrink-0"
                  onClick={() => setModal('override')}
                >
                  {recon.override_reason ? 'Edit reason' : 'Record override reason'}
                </AppButton>
              )}
            </div>
          </Alert>
        )}

        <ThreeWayBridge figures={figures} />

        <VarianceWaterfall
          buckets={buckets}
          figures={figures}
          canRoute={recon.is_editable && Boolean(can?.update)}
          onRoute={setRouteBucket}
          companyId={effectiveCompany}
        />

        {(recon.actions || []).length > 0 && (
          <Card className="border shadow-none rounded-4">
            <CardBody className="p-3 p-md-4">
              <h5 className="fw-bold text-dark mb-1" style={{ fontFamily: 'Outfit, sans-serif' }}>
                Corrections raised
              </h5>
              <small className="text-muted d-block mb-3">
                Every fix goes through a real, approvable document — this reconciliation only records
                that it prompted them.
              </small>
              {recon.actions.map((a) => (
                <div
                  key={a.id}
                  className="d-flex align-items-center justify-content-between py-2 border-bottom"
                >
                  <div>
                    <AppBadge variant="soft-primary" size="sm" className="me-2">
                      {a.document_type_display}
                    </AppBadge>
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
        show={Boolean(routeBucket)}
        onHide={() => setRouteBucket(null)}
        reconciliation={recon}
        bucket={routeBucket}
        lines={routeLines}
        onRouted={reloadDetail}
      />

      <ReasonModal
        show={modal === 'reject'}
        onHide={() => setModal(null)}
        title="Reject reconciliation"
        label="Why is this being rejected?"
        confirmLabel="Reject"
        variant="danger"
        submitting={busy}
        onConfirm={(reason) => act(() => glReconciliationApi.reject(recon.id, reason), 'Rejected.')}
      />
      <ReasonModal
        show={modal === 'reopen'}
        onHide={() => setModal(null)}
        title="Reopen reconciliation"
        label="Why is this being reopened?"
        confirmLabel="Reopen"
        variant="primary"
        submitting={busy}
        onConfirm={(reason) => act(() => glReconciliationApi.reopen(recon.id, reason), 'Reopened.')}
      />
      <ReasonModal
        show={modal === 'override'}
        onHide={() => setModal(null)}
        title="Accept the variance"
        label="Why is this variance being accepted?"
        confirmLabel="Record"
        variant="warning"
        isOverride
        submitting={busy}
        onConfirm={(reason) =>
          act(() => glReconciliationApi.setOverride(recon.id, reason), 'Override recorded.')
        }
      />
    </>
  );
}

export default function GLReconciliationDetailPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Inventory Management"
          title="Inventory GL Reconciliation"
          message="Loading…"
        />
      }
    >
      <ReconciliationDetail />
    </Suspense>
  );
}
