'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Badge, Card, CardBody, Col, ProgressBar, Row, Spinner } from 'react-bootstrap';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  AppButton,
  AppModal,
  IconifyIcon,
  showToast,
  useWorkspaceScope,
} from '@/core';
import InfoAlert from '@/components/ui/InfoAlert';
import formatDate from '@/utils/formatDate';
import KpiStat from '@/components/planning/KpiStat';
import useModulePermissions from '@/hooks/useModulePermissions';
import AccessDeniedView from '@/components/guards/AccessDeniedView';
import {
  AI_TARGETS,
  formatPredictedValue,
  insightApi,
  predictionApi,
} from './aiApi';
import InsightInbox from './InsightInbox';

const confidenceVariant = (c) => {
  const n = Number(c);
  if (Number.isNaN(n)) return 'secondary';
  if (n >= 0.66) return 'success';
  if (n >= 0.33) return 'warning';
  return 'danger';
};

/**
 * AiInsightsTab — Workspace ▸ AI Insights (advisory forecasts + early-warning inbox).
 */
export default function AiInsightsTab({ projectCode: propProjectCode, can: parentCan }) {
  const workspace = useWorkspaceScope();
  const projectCode = propProjectCode || workspace?.projectCode || '';

  const { loading: permissionsLoading, can: moduleCan } = useModulePermissions('pf-ai', [
    'view',
    'run',
    'configure',
  ]);

  const can = useMemo(
    () => ({
      run: Boolean(moduleCan.run || moduleCan.update || parentCan?.run),
    }),
    [moduleCan, parentCan]
  );

  const SCOPE_LEVEL = 'project';
  const [running, setRunning] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const pollRef = useRef(null);

  useEffect(() => () => clearTimeout(pollRef.current), []);

  const enabled = Boolean(projectCode && !permissionsLoading && moduleCan.view);

  const { data: summary = null, isLoading: summaryLoading } = useQuery({
    queryKey: ['pf-ai-exec-summary', projectCode],
    queryFn: async () => {
      const s = await insightApi.executiveSummary(SCOPE_LEVEL, projectCode).catch(() => null);
      return s?.data || s || null;
    },
    enabled,
  });

  const {
    data: predictions = [],
    isLoading: predictionsLoading,
    refetch: refetchPredictions,
  } = useQuery({
    queryKey: ['pf-ai-predictions', projectCode],
    queryFn: async () => {
      const d = await predictionApi
        .list({ scope: projectCode, scope_level: SCOPE_LEVEL, status: 'active' })
        .catch(() => null);
      const rows = d?.results || [];
      const byTarget = {};
      rows.forEach((r) => {
        if (!byTarget[r.target]) byTarget[r.target] = r;
      });
      return Object.values(byTarget);
    },
    enabled,
  });

  const {
    data: insights = [],
    isLoading: insightsLoading,
    refetch: refetchInsights,
  } = useQuery({
    queryKey: ['pf-ai-insights', projectCode],
    queryFn: async () => {
      const d = await insightApi
        .list({ scope: projectCode, scope_level: SCOPE_LEVEL })
        .catch(() => null);
      return d?.results || [];
    },
    enabled,
  });

  const predByTarget = useMemo(() => {
    const m = {};
    predictions.forEach((p) => {
      m[p.target] = p;
    });
    return m;
  }, [predictions]);

  const runPrediction = useCallback(
    async (target) => {
      setRunning(target);
      try {
        await predictionApi.predict({
          target,
          scope_ref: projectCode,
          scope_level: SCOPE_LEVEL,
        });
        showToast('Prediction queued — refreshing shortly…', 'info');
        let tries = 0;
        const poll = () => {
          pollRef.current = setTimeout(async () => {
            await refetchPredictions();
            tries += 1;
            if (tries < 5) poll();
            else setRunning(null);
          }, 3000);
        };
        poll();
      } catch (err) {
        showToast(err?.message || 'Failed to queue prediction.', 'danger');
        setRunning(null);
      }
    },
    [projectCode, refetchPredictions]
  );

  const openDetail = useCallback(async (id) => {
    setDetailLoading(true);
    setDetail({ id });
    try {
      const d = await predictionApi.get(id);
      setDetail(d?.data || d);
    } catch (err) {
      showToast(err?.message || 'Failed to load prediction.', 'danger');
      setDetail(null);
    } finally {
      setDetailLoading(false);
    }
  }, []);

  if (permissionsLoading) {
    return (
      <div className="text-center py-5 text-muted">
        <Spinner animation="border" size="sm" className="me-2" />
        Checking permissions…
      </div>
    );
  }
  if (!moduleCan.view) return <AccessDeniedView tabName="AI Insights" />;

  if (summaryLoading && predictionsLoading) {
    return (
      <div className="text-center py-5 text-muted">
        <Spinner animation="border" size="sm" className="me-2" />
        Loading AI insights…
      </div>
    );
  }

  const openWarnings = insights.filter(
    (i) => i.status === 'new' || i.status === 'acknowledged'
  );

  return (
    <>
      <InfoAlert variant="secondary" className="d-flex align-items-center gap-2">
        <IconifyIcon icon="solar:magic-stick-3-broken" className="text-info" />
        <span>
          <strong>Advisory forecasts.</strong> The AI engine reads planning facts and predicts — it
          never changes your plan. Acting on a recommendation is always your call.
        </span>
      </InfoAlert>

      <div className="d-flex gap-2 mb-3">
        <Link
          href={`/planning-forecasting/projects/${encodeURIComponent(projectCode)}/ai-insights/budget`}
          className="btn btn-sm btn-soft-primary d-inline-flex align-items-center gap-1"
        >
          <IconifyIcon icon="solar:wallet-money-broken" /> Budget AI Insights
        </Link>
        <Link
          href={`/planning-forecasting/projects/${encodeURIComponent(projectCode)}/ai-insights/risk`}
          className="btn btn-sm btn-soft-danger d-inline-flex align-items-center gap-1"
        >
          <IconifyIcon icon="solar:danger-triangle-broken" /> Risk AI Insights
        </Link>
      </div>

      <Card className="border mb-3">
        <CardBody>
          <div className="d-flex align-items-center gap-2 mb-2">
            <IconifyIcon icon="solar:document-text-broken" className="text-primary fs-16" />
            <h6 className="mb-0 fw-semibold">Executive Summary</h6>
            {summary?.generated_at && (
              <span className="text-muted small ms-auto">
                {formatDate(summary.generated_at)}
              </span>
            )}
          </div>
          {summary?.summary ? (
            <p className="text-dark mb-0" style={{ whiteSpace: 'pre-line' }}>
              {summary.summary}
            </p>
          ) : (
            <p className="text-muted small mb-0">
              No active forecasts for this project yet. Run a prediction below to generate a
              summary.
            </p>
          )}
        </CardBody>
      </Card>

      <Row>
        <Col lg={7}>
          <div className="d-flex align-items-center gap-2 mb-2">
            <IconifyIcon icon="solar:crown-star-broken" className="text-primary fs-16" />
            <h6 className="mb-0 fw-semibold">Predictions</h6>
          </div>
          <Row className="g-2">
            {AI_TARGETS.map((t) => {
              const p = predByTarget[t.value];
              const busy = running === t.value;
              return (
                <Col md={6} key={t.value}>
                  <Card className="border h-100">
                    <CardBody className="p-2 px-3">
                      <div className="d-flex align-items-center gap-2 mb-1">
                        <IconifyIcon icon={t.icon} className="text-muted" />
                        <span className="fw-semibold fs-13">{t.label}</span>
                      </div>
                      {p ? (
                        <>
                          <div className="d-flex align-items-baseline gap-2">
                            <span className="fs-18 fw-semibold">
                              {formatPredictedValue(p.predicted_value)}
                            </span>
                            {p.confidence != null && (
                              <Badge bg={confidenceVariant(p.confidence)}>
                                {Math.round(Number(p.confidence) * 100)}%
                              </Badge>
                            )}
                          </div>
                          {p.confidence != null && (
                            <ProgressBar
                              now={Number(p.confidence) * 100}
                              variant={confidenceVariant(p.confidence)}
                              style={{ height: 4 }}
                              className="my-1"
                            />
                          )}
                          <div className="d-flex align-items-center justify-content-between mt-1">
                            <span className="text-muted small">
                              {p.as_of_date ? formatDate(p.as_of_date) : '—'}
                            </span>
                            <div className="d-flex gap-1">
                              <AppButton
                                variant="soft-secondary"
                                size="sm"
                                icon="solar:eye-broken"
                                onClick={() => openDetail(p.id)}
                                title="Explain"
                              />
                              <AppButton
                                variant="soft-primary"
                                size="sm"
                                icon="solar:refresh-broken"
                                loading={busy}
                                onClick={() => runPrediction(t.value)}
                                title={
                                  !can.run
                                    ? 'You do not have permission to run predictions'
                                    : 'Re-run'
                                }
                                disabled={!can.run}
                              />
                            </div>
                          </div>
                        </>
                      ) : (
                        <div className="d-flex align-items-center justify-content-between">
                          <span className="text-muted small">No forecast yet</span>
                          <AppButton
                            variant="soft-primary"
                            size="sm"
                            icon="solar:play-broken"
                            loading={busy}
                            onClick={() => runPrediction(t.value)}
                            title={
                              !can.run ? 'You do not have permission to run predictions' : 'Run'
                            }
                            disabled={!can.run}
                          >
                            Run
                          </AppButton>
                        </div>
                      )}
                    </CardBody>
                  </Card>
                </Col>
              );
            })}
          </Row>
        </Col>

        <Col lg={5}>
          <div className="d-flex align-items-center gap-2 mb-2">
            <IconifyIcon icon="solar:bell-bing-broken" className="text-danger fs-16" />
            <h6 className="mb-0 fw-semibold">Early-Warning Inbox</h6>
            {openWarnings.length > 0 && <Badge bg="danger">{openWarnings.length}</Badge>}
          </div>
          <InsightInbox
            insights={insights}
            loading={insightsLoading}
            onChanged={refetchInsights}
          />
        </Col>
      </Row>

      <AppModal
        show={Boolean(detail)}
        onHide={() => setDetail(null)}
        size="lg"
        title="Prediction Explanation"
        hideFooter
      >
        {detailLoading || !detail?.target ? (
          <div className="text-center py-4 text-muted">
            <Spinner animation="border" size="sm" />
          </div>
        ) : (
          <>
            <Row className="g-3 mb-3">
              <Col xs={6} md={3}>
                <KpiStat
                  label="Predicted"
                  value={formatPredictedValue(detail.predicted_value)}
                  icon="solar:crown-star-broken"
                  variant="primary"
                />
              </Col>
              <Col xs={6} md={3}>
                <KpiStat
                  label="Confidence"
                  value={
                    detail.confidence != null
                      ? `${Math.round(Number(detail.confidence) * 100)}%`
                      : '—'
                  }
                  icon="solar:shield-check-broken"
                  variant={confidenceVariant(detail.confidence)}
                />
              </Col>
              <Col xs={6} md={3}>
                <KpiStat
                  label="Lower"
                  value={
                    detail.lower_bound != null
                      ? formatPredictedValue(detail.lower_bound)
                      : '—'
                  }
                  icon="solar:alt-arrow-down-broken"
                  variant="secondary"
                />
              </Col>
              <Col xs={6} md={3}>
                <KpiStat
                  label="Upper"
                  value={
                    detail.upper_bound != null
                      ? formatPredictedValue(detail.upper_bound)
                      : '—'
                  }
                  icon="solar:alt-arrow-up-broken"
                  variant="secondary"
                />
              </Col>
            </Row>
            <div className="text-muted small mb-2">
              Strategy: <span className="fw-semibold">{detail.strategy_code || '—'}</span> · As of{' '}
              {detail.as_of_date ? formatDate(detail.as_of_date) : '—'}
              {detail.horizon_date && <> · Horizon {formatDate(detail.horizon_date)}</>}
            </div>
            {detail.explanation?.narrative && (
              <p className="text-dark">{detail.explanation.narrative}</p>
            )}
            {Array.isArray(detail.explanation?.drivers) &&
              detail.explanation.drivers.length > 0 && (
                <div className="mb-2">
                  <div
                    className="text-muted text-uppercase fw-semibold mb-1"
                    style={{ fontSize: '0.66rem' }}
                  >
                    Drivers
                  </div>
                  <ul className="mb-0 ps-3">
                    {detail.explanation.drivers.map((d, i) => (
                      <li key={i} className="small">
                        {typeof d === 'string'
                          ? d
                          : d.label ||
                            d.name ||
                            `${d.feature || ''} ${d.value ?? ''}`.trim() ||
                            JSON.stringify(d)}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
          </>
        )}
      </AppModal>
    </>
  );
}
