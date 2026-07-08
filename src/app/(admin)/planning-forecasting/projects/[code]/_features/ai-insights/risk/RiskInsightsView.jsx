'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Badge, Card, CardBody, Col, Modal, ProgressBar, Row, Spinner } from 'react-bootstrap'
import { useParams, useRouter } from 'next/navigation'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import KpiStat from '@/components/planning/KpiStat'
import {
  predictionApi, insightApi, formatPredictedValue
} from '../../../../../_features/ai/aiApi'
import InsightInbox from '../../../../../_features/ai/InsightInbox'
import useOpt from '@/hooks/useOpt'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

const RISK_TARGETS = [
  { value: 'risk_score', label: 'Risk Score', icon: 'solar:danger-triangle-broken' },
  { value: 'defect_rate', label: 'Defect Rate', icon: 'solar:bug-broken' },
  { value: 'completion_date', label: 'Completion Date', icon: 'solar:calendar-mark-broken' },
]

const confidenceVariant = (c) => {
  const n = Number(c)
  if (Number.isNaN(n)) return 'secondary'
  if (n >= 0.66) return 'success'
  if (n >= 0.33) return 'warning'
  return 'danger'
}

export default function RiskInsightsView() {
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
  const allTargetOptions = useOpt(utilsData?.target_choices)
  const RISK_TARGET_KEYS = ['risk_score', 'defect_rate', 'completion_date']
  const targetOptions = useMemo(() => {
    return allTargetOptions.filter((opt) => RISK_TARGET_KEYS.includes(opt.value))
  }, [allTargetOptions])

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
      const allInsights = d?.results || []
      const riskInsights = allInsights.filter(
        (ins) =>
          ins.category === 'risk' ||
          ins.insight_type?.includes('risk') ||
          ins.title?.toLowerCase().includes('risk') ||
          ins.title?.toLowerCase().includes('defect') ||
          ins.title?.toLowerCase().includes('delay') ||
          ins.title?.toLowerCase().includes('warning')
      )
      setInsights(riskInsights)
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
    router.push(`/planning-forecasting/projects/${projectCode}?tab=ai`)
  }

  const openWarnings = insights.filter((i) => i.status === 'new' || i.status === 'acknowledged')

  return (
    <ModuleStateGuard
      initLoading={permissionsLoading || loading}
      subName="Planning & Forecasting"
      title="Risk AI Insights"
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
          <h4 className="mb-0 fw-semibold">Risk AI Insights</h4>
        </div>
        <span className="text-muted font-monospace">{projectCode}</span>
      </div>

      <InfoAlert variant="secondary" className="d-flex align-items-center gap-2 mb-3">
        <IconifyIcon icon="solar:magic-stick-3-broken" className="text-info fs-18" />
        <span>
          <strong>Advisory risk forecasts.</strong> These predictions target risk factors (overall risk score, defects, completion/delay risk). They are strictly advisory and never mutate your actual plans or records.
        </span>
      </InfoAlert>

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
              <h6 className="mb-0 fw-semibold">Executive AI Summary (Risk context)</h6>
              {summary.generated_at && <span className="text-muted small ms-auto">{formatDate(summary.generated_at)}</span>}
            </div>
            <p className="text-dark mb-0" style={{ whiteSpace: 'pre-line' }}>{summary.summary}</p>
          </CardBody>
        </Card>
      )}

      <Row className="g-3">
        <Col lg={7}>
          <div className="d-flex align-items-center gap-2 mb-2">
            <IconifyIcon icon="solar:crown-star-broken" className="text-primary fs-16" />
            <h6 className="mb-0 fw-semibold">Risk Predictions</h6>
          </div>
          <Row className="g-3">
            {RISK_TARGETS.map((t) => {
              const p = predByTarget[t.value]
              const busy = running === t.value
              return (
                <Col md={12} key={t.value}>
                  <Card className="border h-100 shadow-sm">
                    <CardBody className="p-3">
                      <div className="d-flex align-items-center justify-content-between mb-2">
                        <div className="d-flex align-items-center gap-2">
                          <IconifyIcon icon={t.icon} className="text-muted fs-18" />
                          <span className="fw-semibold fs-14">{t.label}</span>
                        </div>
                        {p && p.confidence != null && (
                          <Badge bg={confidenceVariant(p.confidence)}>
                            Confidence: {Math.round(Number(p.confidence) * 100)}%
                          </Badge>
                        )}
                      </div>
                      {p ? (
                        <>
                          <div className="d-flex align-items-baseline gap-2 mb-2">
                            <span className="fs-22 fw-bold text-primary">{formatPredictedValue(p.predicted_value)}</span>
                            <span className="text-muted small">as of {p.as_of_date ? formatDate(p.as_of_date) : '—'}</span>
                          </div>
                          {p.confidence != null && (
                            <ProgressBar
                              now={Number(p.confidence) * 100}
                              variant={confidenceVariant(p.confidence)}
                              style={{ height: 6 }}
                              className="mb-3"
                            />
                          )}
                          <div className="d-flex justify-content-end gap-2">
                            <AppButton
                              variant="soft-secondary"
                              size="sm"
                              icon="solar:eye-broken"
                              onClick={() => openDetail(p.id)}
                            >
                              Explain Prediction
                            </AppButton>
                            {canUpdate && (
                              <AppButton
                                variant="soft-primary"
                                size="sm"
                                icon="solar:refresh-broken"
                                loading={busy}
                                onClick={() => runPrediction(t.value)}
                              >
                                Re-run
                              </AppButton>
                            )}
                          </div>
                        </>
                      ) : (
                        <div className="d-flex align-items-center justify-content-between py-2">
                          <span className="text-muted small">No risk forecast generated yet.</span>
                          {canUpdate && (
                            <AppButton
                              variant="soft-primary"
                              size="sm"
                              icon="solar:play-broken"
                              loading={busy}
                              onClick={() => runPrediction(t.value)}
                            >
                              Run Forecast
                            </AppButton>
                          )}
                        </div>
                      )}
                    </CardBody>
                  </Card>
                </Col>
              )
            })}
          </Row>
        </Col>

        <Col lg={5}>
          <div className="d-flex align-items-center gap-2 mb-2">
            <IconifyIcon icon="solar:bell-bing-broken" className="text-danger fs-16" />
            <h6 className="mb-0 fw-semibold">Risk Warning Inbox</h6>
            {openWarnings.length > 0 && <Badge bg="danger">{openWarnings.length}</Badge>}
          </div>
          <InsightInbox insights={insights} loading={insightsLoading} onChanged={loadInsights} />
        </Col>
      </Row>

      <Modal show={!!detail} onHide={() => setDetail(null)} centered size="lg">
        <Modal.Header closeButton>
          <Modal.Title className="fs-16 fw-semibold text-primary">Risk Prediction Explanation</Modal.Title>
        </Modal.Header>
        <Modal.Body>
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
                    value={detail.confidence != null ? `${Math.round(Number(detail.confidence) * 100)}%` : '—'}
                    icon="solar:shield-check-broken"
                    variant={confidenceVariant(detail.confidence)}
                  />
                </Col>
                <Col xs={6} md={3}>
                  <KpiStat
                    label="Lower Bound"
                    value={detail.lower_bound != null ? formatPredictedValue(detail.lower_bound) : '—'}
                    icon="solar:alt-arrow-down-broken"
                    variant="secondary"
                  />
                </Col>
                <Col xs={6} md={3}>
                  <KpiStat
                    label="Upper Bound"
                    value={detail.upper_bound != null ? formatPredictedValue(detail.upper_bound) : '—'}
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
              {detail.explanation?.narrative && <p className="text-dark">{detail.explanation.narrative}</p>}
              {Array.isArray(detail.explanation?.drivers) && detail.explanation.drivers.length > 0 && (
                <div className="mb-2">
                  <div className="text-muted text-uppercase fw-semibold mb-1" style={{ fontSize: '0.66rem' }}>
                    Key Drivers
                  </div>
                  <ul className="mb-0 ps-3">
                    {detail.explanation.drivers.map((d, i) => (
                      <li key={i} className="small">
                        {typeof d === 'string'
                          ? d
                          : d.label || d.name || `${d.feature || ''} ${d.value ?? ''}`.trim() || JSON.stringify(d)}
                      </li>
                    ))}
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
