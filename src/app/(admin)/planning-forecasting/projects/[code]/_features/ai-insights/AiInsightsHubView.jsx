'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Badge, Card, CardBody, Col, Modal, ProgressBar, Row, Spinner } from 'react-bootstrap'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import KpiStat from '@/components/planning/KpiStat'
import {
  predictionApi, insightApi, formatPredictedValue, AI_TARGETS
} from '../../../../_features/ai/aiApi'
import InsightInbox from '../../../../_features/ai/InsightInbox'
import useOpt from '@/hooks/useOpt'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

const confidenceVariant = (c) => {
  const n = Number(c)
  if (Number.isNaN(n)) return 'secondary'
  if (n >= 0.66) return 'success'
  if (n >= 0.33) return 'warning'
  return 'danger'
}

export default function AiInsightsHubView() {
  const params = useParams()
  const router = useRouter()
  const projectCode = decodeURIComponent(params.code)
  const SCOPE_LEVEL = 'project'

  const { loading: permissionsLoading, can } = useModulePermissions('project-ai-insights')
  const canUpdate = can.update

  const [summary, setSummary] = useState(null)
  const [predictions, setPredictions] = useState([])
  const [insights, setInsights] = useState([])
  const [loading, setLoading] = useState(true)
  const [insightsLoading, setInsightsLoading] = useState(false)
  const [running, setRunning] = useState(null)
  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const pollRef = useRef(null)

  const [utilsData, setUtilsData] = useState(null)
  const [utilsLoading, setUtilsLoading] = useState(false)
  const [companyId, setCompanyId] = useState('')
  const [selectedTarget, setSelectedTarget] = useState('')

  const companyOptions = useOpt(utilsData?.companies || [], 'id', 'company_name')
  const targetOptions = useOpt(utilsData?.target_choices)

  const loadPredictions = useCallback(async () => {
    const d = await predictionApi.list({ scope: projectCode, scope_level: SCOPE_LEVEL, status: 'active' }).catch(() => null)
    const rows = d?.results || []
    const byTarget = {}
    rows.forEach((r) => { if (!byTarget[r.target]) byTarget[r.target] = r })
    setPredictions(Object.values(byTarget))
  }, [projectCode])

  const loadInsights = useCallback(async () => {
    setInsightsLoading(true)
    try {
      const d = await insightApi.list({ scope: projectCode, scope_level: SCOPE_LEVEL }).catch(() => null)
      setInsights(d?.results || [])
    } finally {
      setInsightsLoading(false)
    }
  }, [projectCode])

  const loadUtils = useCallback(async () => {
    setUtilsLoading(true)
    try {
      const res = await predictionApi.utils().catch(() => null)
      setUtilsData(res || null)
      if (res?.companies?.length > 0) {
        setCompanyId(res.companies[0].id)
      }
    } catch (err) {
      console.error('Failed to load AI utils:', err)
    } finally {
      setUtilsLoading(false)
    }
  }, [])

  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      const [s] = await Promise.all([
        insightApi.executiveSummary(SCOPE_LEVEL, projectCode).catch(() => null),
        loadPredictions(),
        loadInsights(),
        loadUtils(),
      ])
      setSummary(s?.data || s)
    } catch (err) {
      showToast(err.message || 'Failed to load AI insights.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [projectCode, loadPredictions, loadInsights, loadUtils])

  useEffect(() => {
    loadAll()
    return () => clearTimeout(pollRef.current)
  }, [loadAll])

  const predByTarget = useMemo(() => {
    const m = {}
    predictions.forEach((p) => { m[p.target] = p })
    return m
  }, [predictions])

  const runPrediction = useCallback(async (target) => {
    setRunning(target)
    try {
      const payload = {
        target,
        scope_ref: projectCode,
        scope_level: SCOPE_LEVEL,
      }
      if (companyId) {
        payload.company_id = companyId
      }
      await predictionApi.predict(payload)
      showToast('Prediction queued — refreshing shortly…', 'info')
      let tries = 0
      const poll = () => {
        pollRef.current = setTimeout(async () => {
          await loadPredictions()
          tries += 1
          if (tries < 5) poll()
          else setRunning(null)
        }, 3000)
      }
      poll()
    } catch (err) {
      showToast(err.message || 'Failed to queue prediction.', 'danger')
      setRunning(null)
    }
  }, [projectCode, loadPredictions, companyId])

  const handleRunPredictionFromDropdown = () => {
    if (selectedTarget) {
      runPrediction(selectedTarget)
    }
  }

  const openDetail = useCallback(async (id) => {
    setDetailLoading(true)
    setDetail({ id })
    try {
      const d = await predictionApi.get(id)
      setDetail(d?.data || d)
    } catch (err) {
      showToast(err.message || 'Failed to load prediction.', 'danger')
      setDetail(null)
    } finally {
      setDetailLoading(false)
    }
  }, [])

  const handleBack = () => {
    router.push(`/planning-forecasting/projects/${projectCode}`)
  }

  const openWarnings = insights.filter((i) => i.status === 'new' || i.status === 'acknowledged')

  return (
    <ModuleStateGuard
      initLoading={permissionsLoading || loading}
      subName="Planning & Forecasting"
      title="Project AI Insights Hub"
      message="Loading AI insights..."
    >
      <div className="d-flex align-items-center justify-content-between mb-3">
        <div className="d-flex align-items-center gap-2">
          <AppButton
            variant="soft-secondary"
            size="sm"
            icon="solar:alt-arrow-left-broken"
            onClick={handleBack}
          >
            Back to Project
          </AppButton>
          <h4 className="mb-0 fw-semibold">AI Insights Hub</h4>
        </div>
        <span className="text-muted font-monospace">{projectCode}</span>
      </div>

      <InfoAlert variant="secondary" className="d-flex align-items-center gap-2 mb-3">
        <IconifyIcon icon="solar:magic-stick-3-broken" className="text-info fs-18" />
        <span>
          <strong>Project Advisory Forecasts.</strong> Explore specialized advisory domains below or review overall predictions and early warning inbox warnings.
        </span>
      </InfoAlert>

      {/* Categories Quick Navigation */}
      <Row className="g-3 mb-3">
        <Col md={6}>
          <Card className="border border-primary-subtle shadow-sm h-100 position-relative overflow-hidden">
            <div
              className="position-absolute top-0 end-0 p-3 opacity-25"
              style={{ pointerEvents: 'none' }}
            >
              <IconifyIcon icon="solar:wallet-money-broken" className="text-primary" style={{ fontSize: '5rem' }} />
            </div>
            <CardBody className="d-flex flex-column justify-content-between p-4">
              <div>
                <div className="d-flex align-items-center gap-2 mb-2">
                  <Badge bg="primary">Financial & Cost</Badge>
                </div>
                <h5 className="fw-semibold text-primary mb-2">Budget AI Insights</h5>
                <p className="text-muted small mb-3">
                  Analyze cost overrun probabilities, cashflow predictions, and burn rate forecasts based on real-time project metrics.
                </p>
              </div>
              <Link
                href={`/planning-forecasting/projects/${projectCode}/ai-insights/budget`}
                className="btn btn-primary d-inline-flex align-items-center justify-content-center gap-1 mt-2"
              >
                View Budget Insights <IconifyIcon icon="solar:alt-arrow-right-broken" />
              </Link>
            </CardBody>
          </Card>
        </Col>

        <Col md={6}>
          <Card className="border border-danger-subtle shadow-sm h-100 position-relative overflow-hidden">
            <div
              className="position-absolute top-0 end-0 p-3 opacity-25"
              style={{ pointerEvents: 'none' }}
            >
              <IconifyIcon icon="solar:danger-triangle-broken" className="text-danger" style={{ fontSize: '5rem' }} />
            </div>
            <CardBody className="d-flex flex-column justify-content-between p-4">
              <div>
                <div className="d-flex align-items-center gap-2 mb-2">
                  <Badge bg="danger">Safety & Execution</Badge>
                </div>
                <h5 className="fw-semibold text-danger mb-2">Risk AI Insights</h5>
                <p className="text-muted small mb-3">
                  Evaluate project risk scores, defect rate predictions, and completion/delay forecast timelines.
                </p>
              </div>
              <Link
                href={`/planning-forecasting/projects/${projectCode}/ai-insights/risk`}
                className="btn btn-danger d-inline-flex align-items-center justify-content-center gap-1 mt-2"
              >
                View Risk Insights <IconifyIcon icon="solar:alt-arrow-right-broken" />
              </Link>
            </CardBody>
          </Card>
        </Col>
      </Row>

      {/* Filters/Actions section */}
      <Card className="border mb-3 shadow-sm bg-light-subtle">
        <CardBody className="p-3">
          <Row className="align-items-end g-2">
            <Col xs={12} md={5}>
              <UniversalSearchableDropdown
                label="Company"
                required
                options={companyOptions}
                value={companyId}
                onChange={(e) => setCompanyId(e.target.value)}
                placeholder={utilsLoading ? 'Loading companies...' : 'Select company...'}
                showIcon={false}
              />
            </Col>
            <Col xs={12} md={5}>
              <UniversalSearchableDropdown
                label="Forecast Target"
                required
                options={targetOptions}
                value={selectedTarget}
                onChange={(e) => setSelectedTarget(e.target.value)}
                placeholder={utilsLoading ? 'Loading targets...' : 'Select target...'}
                showIcon={false}
              />
            </Col>
            <Col xs={12} md={2} className="d-grid">
              <AppButton
                variant="primary"
                loading={running === selectedTarget && running !== null}
                onClick={handleRunPredictionFromDropdown}
                disabled={!companyId || !selectedTarget || running !== null}
                icon="solar:play-broken"
                style={{ height: 38 }}
              >
                Run Forecast
              </AppButton>
            </Col>
          </Row>
        </CardBody>
      </Card>

      {summary?.summary && (
        <Card className="border mb-3 shadow-sm">
          <CardBody>
            <div className="d-flex align-items-center gap-2 mb-2">
              <IconifyIcon icon="solar:document-text-broken" className="text-primary fs-16" />
              <h6 className="mb-0 fw-semibold">Executive Summary</h6>
              {summary.generated_at && <span className="text-muted small ms-auto">{formatDate(summary.generated_at)}</span>}
            </div>
            <p className="text-dark mb-0" style={{ whiteSpace: 'pre-line' }}>{summary.summary}</p>
          </CardBody>
        </Card>
      )}

      <Row className="g-3">
        {/* Predictions list */}
        <Col lg={7}>
          <div className="d-flex align-items-center gap-2 mb-2">
            <IconifyIcon icon="solar:crown-star-broken" className="text-primary fs-16" />
            <h6 className="mb-0 fw-semibold">All Forecast Targets</h6>
          </div>
          <Row className="g-2">
            {AI_TARGETS.map((t) => {
              const p = predByTarget[t.value]
              const busy = running === t.value
              return (
                <Col md={6} key={t.value}>
                  <Card className="border h-100 shadow-sm">
                    <CardBody className="p-2 px-3">
                      <div className="d-flex align-items-center gap-2 mb-1">
                        <IconifyIcon icon={t.icon} className="text-muted" />
                        <span className="fw-semibold fs-13">{t.label}</span>
                      </div>
                      {p ? (
                        <>
                          <div className="d-flex align-items-baseline gap-2">
                            <span className="fs-18 fw-semibold">{formatPredictedValue(p.predicted_value)}</span>
                            {p.confidence != null && <Badge bg={confidenceVariant(p.confidence)}>{Math.round(Number(p.confidence) * 100)}%</Badge>}
                          </div>
                          {p.confidence != null && <ProgressBar now={Number(p.confidence) * 100} variant={confidenceVariant(p.confidence)} style={{ height: 4 }} className="my-1" />}
                          <div className="d-flex align-items-center justify-content-between mt-1">
                            <span className="text-muted small">{p.as_of_date ? formatDate(p.as_of_date) : '—'}</span>
                            <div className="d-flex gap-1">
                              <AppButton variant="soft-secondary" size="sm" icon="solar:eye-broken" onClick={() => openDetail(p.id)} title="Explain" />
                              {canUpdate && <AppButton variant="soft-primary" size="sm" icon="solar:refresh-broken" loading={busy} onClick={() => runPrediction(t.value)} title="Re-run" />}
                            </div>
                          </div>
                        </>
                      ) : (
                        <div className="d-flex align-items-center justify-content-between">
                          <span className="text-muted small">No forecast yet</span>
                          {canUpdate && <AppButton variant="soft-primary" size="sm" icon="solar:play-broken" loading={busy} onClick={() => runPrediction(t.value)}>Run</AppButton>}
                        </div>
                      )}
                    </CardBody>
                  </Card>
                </Col>
              )
            })}
          </Row>
        </Col>

        {/* Warnings inbox */}
        <Col lg={5}>
          <div className="d-flex align-items-center gap-2 mb-2">
            <IconifyIcon icon="solar:bell-bing-broken" className="text-danger fs-16" />
            <h6 className="mb-0 fw-semibold">Early-Warning Inbox</h6>
            {openWarnings.length > 0 && <Badge bg="danger">{openWarnings.length}</Badge>}
          </div>
          <InsightInbox insights={insights} loading={insightsLoading} onChanged={loadInsights} />
        </Col>
      </Row>

      <Modal show={!!detail} onHide={() => setDetail(null)} centered size="lg">
        <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">Prediction Explanation</Modal.Title></Modal.Header>
        <Modal.Body>
          {detailLoading || !detail?.target ? (
            <div className="text-center py-4 text-muted"><Spinner animation="border" size="sm" /></div>
          ) : (
            <>
              <Row className="g-3 mb-3">
                <Col xs={6} md={3}><KpiStat label="Predicted" value={formatPredictedValue(detail.predicted_value)} icon="solar:crown-star-broken" variant="primary" /></Col>
                <Col xs={6} md={3}><KpiStat label="Confidence" value={detail.confidence != null ? `${Math.round(Number(detail.confidence) * 100)}%` : '—'} icon="solar:shield-check-broken" variant={confidenceVariant(detail.confidence)} /></Col>
                <Col xs={6} md={3}><KpiStat label="Lower" value={detail.lower_bound != null ? formatPredictedValue(detail.lower_bound) : '—'} icon="solar:alt-arrow-down-broken" variant="secondary" /></Col>
                <Col xs={6} md={3}><KpiStat label="Upper" value={detail.upper_bound != null ? formatPredictedValue(detail.upper_bound) : '—'} icon="solar:alt-arrow-up-broken" variant="secondary" /></Col>
              </Row>
              <div className="text-muted small mb-2">
                Strategy: <span className="fw-semibold">{detail.strategy_code || '—'}</span> · As of {detail.as_of_date ? formatDate(detail.as_of_date) : '—'}
                {detail.horizon_date && <> · Horizon {formatDate(detail.horizon_date)}</>}
              </div>
              {detail.explanation?.narrative && <p className="text-dark">{detail.explanation.narrative}</p>}
              {Array.isArray(detail.explanation?.drivers) && detail.explanation.drivers.length > 0 && (
                <div className="mb-2">
                  <div className="text-muted text-uppercase fw-semibold mb-1" style={{ fontSize: '0.66rem' }}>Drivers</div>
                  <ul className="mb-0 ps-3">
                    {detail.explanation.drivers.map((d, i) => <li key={i} className="small">{typeof d === 'string' ? d : (d.label || d.name || `${d.feature || ''} ${d.value ?? ''}`.trim() || JSON.stringify(d))}</li>)}
                  </ul>
                </div>
              )}
            </>
          )}
        </Modal.Body>
      </Modal>
    </ModuleStateGuard>
  )
}
