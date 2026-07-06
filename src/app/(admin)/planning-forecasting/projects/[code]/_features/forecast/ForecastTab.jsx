'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Badge, Card, CardBody, Col, Form, Modal, Row, Spinner, Table } from 'react-bootstrap'
import { Line, Bar } from 'react-chartjs-2'
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, Filler } from 'chart.js'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import CardTabs from '@/components/ui/CardTabs'
import { useModal } from '@/hooks/useModalView'
import useActionConfirm from '@/hooks/useActionConfirm'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { formatAmount } from '@/utils/numberFormatter'
import KpiStat from '@/components/planning/KpiStat'
import StatusBadge from '@/components/planning/StatusBadge'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import { useRouter, useSearchParams } from 'next/navigation'

import { schedulesApi } from '../schedules/utils/schedulesApi'
import { forecastScheduleApi, delayEventApi, simulationApi } from './utils/forecastApi'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, Filler)

const SUB_TABS = [
  { eventKey: 'evm', label: 'EVM & Critical Path', icon: 'solar:speedometer-middle-broken' },
  { eventKey: 'burn', label: 'Burn / S-Curve', icon: 'solar:chart-2-broken' },
  { eventKey: 'prediction', label: 'Prediction', icon: 'solar:crown-star-broken' },
  { eventKey: 'delays', label: 'Delays', icon: 'solar:hourglass-broken' },
  { eventKey: 'montecarlo', label: 'Monte-Carlo', icon: 'solar:dice-broken' },
]

const ALLOW_ALL = { update: true, reschedule: true, simulate: true }
const daysBetween = (a, b) => { if (!a || !b) return 0; return Math.round((new Date(b) - new Date(a)) / 86400000) }

const ForecastTab = ({ projectCode, companyId, can = ALLOW_ALL }) => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const urlScheduleId = searchParams.get('scheduleId')

  const [activeTab, setActiveTab] = useState('evm')
  const [schedules, setSchedules] = useState([])
  const [scheduleId, setScheduleId] = useState(null)
  const [loadingSched, setLoadingSched] = useState(false)

  const { triggerConfirm, confirmModalProps } = useActionConfirm()

  // Fetch options (series, periods, companies) using the useModuleUtils hook
  const {
    series = {},
    period = {},
    initLoading: utilsLoading,
  } = useModuleUtils(
    forecastScheduleApi.utils,
    {
      series: { default: {} },
      period: { default: {} },
    },
    {
      companyId: companyId,
      urlKey: 'company_id',
    }
  )

  const seriesOptions = useOpt(series)
  const periodOptions = useOpt(period)

  // Fetch list of schedules
  useEffect(() => {
    if (!companyId) return
    setLoadingSched(true)
    schedulesApi.list(companyId, projectCode)
      .then((d) => {
        const rows = d?.results || []
        setSchedules(rows)
      })
      .catch((err) => showToast(err.message || 'Failed to load schedules.', 'danger'))
      .finally(() => setLoadingSched(false))
  }, [companyId, projectCode])

  // Sync and auto-select latest schedule version
  useEffect(() => {
    if (!schedules.length) return

    const currentUrlParam = new URLSearchParams(window.location.search).get('scheduleId')

    const sortedSchedules = [...schedules].sort((a, b) => {
      const verA = parseFloat(a.version) || 0
      const verB = parseFloat(b.version) || 0
      return verB - verA
    })
    const latestId = sortedSchedules[0]?.id || null

    let targetId = currentUrlParam
    if (!targetId || !schedules.some((s) => String(s.id) === String(targetId))) {
      targetId = latestId
    }

    if (targetId && String(scheduleId) !== String(targetId)) {
      setScheduleId(targetId)
      const params = new URLSearchParams(window.location.search)
      params.set('scheduleId', targetId)
      router.replace(`${window.location.pathname}?${params.toString()}`, { scroll: false })
    }
  }, [schedules, scheduleId, router])

  const handleScheduleChange = (e) => {
    const newId = e.target.value
    setScheduleId(newId)
    const params = new URLSearchParams(window.location.search)
    if (newId) {
      params.set('scheduleId', newId)
    } else {
      params.delete('scheduleId')
    }
    router.replace(`${window.location.pathname}?${params.toString()}`, { scroll: false })
  }

  const scheduleOptions = useMemo(() => {
    return schedules.map((s) => ({
      value: s.id,
      label: `${s.title} v${s.version}${s.is_locked ? ' 🔒' : ''}`,
    }))
  }, [schedules])

  if (!companyId) return <InfoAlert variant="info">Open this project from the <strong>Projects</strong> list so the workspace knows its company.</InfoAlert>
  if (loadingSched || utilsLoading) return <div className="text-center py-5 text-muted"><Spinner animation="border" size="sm" className="me-2" />Loading forecast data…</div>
  if (!scheduleId) return <InfoAlert variant="info">Build a schedule (Schedule tab) before running forecasts.</InfoAlert>

  return (
    <>
      {schedules.length > 0 && (
        <div className="d-flex align-items-center gap-2 mb-3">
          <span className="text-muted small me-1">Schedule:</span>
          <div style={{ width: '280px' }}>
            <UniversalSearchableDropdown
              options={scheduleOptions}
              value={scheduleId || ''}
              onChange={handleScheduleChange}
              placeholder="Select schedule"
              showIcon={false}
              compact={true}
              hidePlaceholderOption
            />
          </div>
        </div>
      )}
      <Card className="border">
        <CardTabs tabs={SUB_TABS} activeKey={activeTab} onSelect={setActiveTab} />
        <CardBody>
          {activeTab === 'evm' && <EvmView scheduleId={scheduleId} can={can} triggerConfirm={triggerConfirm} />}
          {activeTab === 'burn' && <BurnView scheduleId={scheduleId} seriesOptions={seriesOptions} periodOptions={periodOptions} />}
          {activeTab === 'prediction' && <PredictionView scheduleId={scheduleId} />}
          {activeTab === 'delays' && <DelaysView scheduleId={scheduleId} can={can} triggerConfirm={triggerConfirm} />}
          {activeTab === 'montecarlo' && <MonteCarloView scheduleId={scheduleId} can={can} triggerConfirm={triggerConfirm} />}
        </CardBody>
      </Card>

      <ActionConfirmModal {...confirmModalProps} />
    </>
  )
}

// ── EVM + Critical Path ──
const EvmView = ({ scheduleId, can, triggerConfirm }) => {
  const [evm, setEvm] = useState(null)
  const [cp, setCp] = useState(null)
  const [loading, setLoading] = useState(false)
  const [acting, setActing] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [e, c] = await Promise.all([
        forecastScheduleApi.evm(scheduleId).catch(() => null),
        forecastScheduleApi.criticalPath(scheduleId).catch(() => null),
      ])
      setEvm(e?.data || e)
      setCp(c?.data || c)
    } catch (err) {
      showToast(err.message, 'danger')
    } finally {
      setLoading(false)
    }
  }, [scheduleId])

  useEffect(() => {
    load()
  }, [load])

  const recalc = () => {
    triggerConfirm({
      actionName: 'Recalculate CPM',
      message: 'Are you sure you want to recalculate the critical path method (CPM) metrics for this schedule?',
      variant: 'warning',
      onConfirm: async () => {
        setActing(true)
        try {
          await forecastScheduleApi.recalculate(scheduleId)
          showToast('CPM recalculated.', 'success')
          load()
        } catch (err) {
          showToast(err.message || 'Recalculate failed. Has the schedule been baselined with tasks?', 'danger')
        } finally {
          setActing(false)
        }
      }
    })
  }

  const spi = evm?.schedule_performance_index
  const cpi = evm?.cost_performance_index

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <span className="text-muted small">Earned-value metrics + critical path (run CPM first if empty).</span>
        {can.update && <AppButton variant="soft-primary" size="sm" icon="solar:refresh-broken" loading={acting} onClick={recalc}>Recalculate CPM</AppButton>}
      </div>
      {loading ? <div className="text-center py-4 text-muted"><Spinner animation="border" size="sm" /></div> : (
        <>
          <Row className="g-3 mb-3">
            <Col xs={6} md={3}><KpiStat label="SPI" value={spi != null ? Number(spi).toFixed(2) : '—'} icon="solar:speedometer-low-broken" variant={spi >= 1 ? 'success' : spi != null ? 'danger' : 'secondary'} /></Col>
            <Col xs={6} md={3}><KpiStat label="CPI" value={cpi != null ? Number(cpi).toFixed(2) : '—'} icon="solar:speedometer-middle-broken" variant={cpi >= 1 ? 'success' : cpi != null ? 'danger' : 'secondary'} /></Col>
            <Col xs={6} md={3}><KpiStat label="EAC" value={evm?.estimate_at_completion != null ? formatAmount(evm.estimate_at_completion) : '—'} icon="solar:wallet-money-broken" variant="warning" /></Col>
            <Col xs={6} md={3}><KpiStat label="Progress" value={evm?.overall_progress_percentage != null ? `${evm.overall_progress_percentage}%` : '—'} icon="solar:chart-broken" variant="info" /></Col>
          </Row>
          <Row className="g-2 mb-3">
            <Col md={4}><div className="text-muted small">Forecasted end</div><div className="fw-semibold">{evm?.forecasted_end_date ? formatDate(evm.forecasted_end_date) : '—'}</div></Col>
            <Col md={4}><div className="text-muted small">Planned / Earned value</div><div className="fw-semibold">{formatAmount(evm?.planned_value || 0)} / {formatAmount(evm?.earned_value || 0)}</div></Col>
            <Col md={4}><div className="text-muted small">Schedule variance (days)</div><div className="fw-semibold">{evm?.schedule_variance_days ?? '—'}</div></Col>
          </Row>
          <h6 className="fw-semibold mt-3 d-flex align-items-center gap-2"><IconifyIcon icon="solar:routing-2-broken" className="text-danger" />Critical Path {cp?.critical_task_count != null && <Badge bg="danger">{cp.critical_task_count}</Badge>}</h6>
          {!cp?.tasks?.length ? <span className="text-muted small">No critical path yet — recalculate CPM.</span> : (
            <Table responsive bordered hover className="align-middle mb-0">
              <thead className="bg-light-subtle">
                <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
                  <th>Task</th>
                  <th className="text-center">Early Start</th>
                  <th className="text-center">Early Finish</th>
                  <th className="text-center">Total Float</th>
                </tr>
              </thead>
              <tbody>
                {cp.tasks.map((t) => (
                  <tr key={t.id}>
                    <td>{t.task_name || t.task}</td>
                    <td className="small text-center">{t.early_start ? formatDate(t.early_start) : '—'}</td>
                    <td className="small text-center">{t.early_finish ? formatDate(t.early_finish) : '—'}</td>
                    <td className="text-center">{t.total_float_days ?? 0}d</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </>
      )}
    </>
  )
}

// ── Burn / S-curve ──
const BurnView = ({ scheduleId, seriesOptions, periodOptions }) => {
  const [type, setType] = useState('')
  const [period, setPeriod] = useState('')
  const [burn, setBurn] = useState(null)
  const [loading, setLoading] = useState(false)

  // Set default dropdown values once options are loaded
  useEffect(() => {
    if (seriesOptions?.length && !type) {
      setType(seriesOptions[0].value)
    }
  }, [seriesOptions, type])

  useEffect(() => {
    if (periodOptions?.length && !period) {
      setPeriod(periodOptions[0].value)
    }
  }, [periodOptions, period])

  const run = useCallback(async () => {
    if (!type || !period) return
    setLoading(true)
    try {
      const d = await forecastScheduleApi.burn(scheduleId, { type, period })
      setBurn(d?.data || d)
    } catch (err) {
      showToast(err.message || 'Burn failed.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [scheduleId, type, period])

  useEffect(() => {
    run()
  }, [run])

  const points = useMemo(() => (burn?.points || []).slice().sort((a, b) => (a.as_of_date || '').localeCompare(b.as_of_date || '')), [burn])
  const data = useMemo(() => ({
    labels: points.map((p) => p.as_of_date),
    datasets: [
      {
        label: 'Planned Value',
        data: points.map((p) => Number(p.planned_value) || 0),
        borderColor: '#6366f1',
        backgroundColor: 'rgba(99, 102, 241, 0.04)',
        borderWidth: 3,
        pointRadius: 4,
        pointHoverRadius: 7,
        pointBackgroundColor: '#ffffff',
        pointBorderColor: '#6366f1',
        pointBorderWidth: 2,
        pointHoverBackgroundColor: '#6366f1',
        pointHoverBorderColor: '#ffffff',
        pointHoverBorderWidth: 2,
        fill: true,
        tension: 0.35,
      },
      {
        label: 'Actual Cost',
        data: points.map((p) => Number(p.actual_value) || 0),
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.04)',
        borderWidth: 3,
        pointRadius: 4,
        pointHoverRadius: 7,
        pointBackgroundColor: '#ffffff',
        pointBorderColor: '#10b981',
        pointBorderWidth: 2,
        pointHoverBackgroundColor: '#10b981',
        pointHoverBorderColor: '#ffffff',
        pointHoverBorderWidth: 2,
        fill: true,
        tension: 0.35,
      },
      {
        label: 'Remaining Value',
        data: points.map((p) => Number(p.remaining) || 0),
        borderColor: '#f59e0b',
        borderWidth: 3,
        borderDash: [5, 4],
        pointRadius: 4,
        pointHoverRadius: 7,
        pointBackgroundColor: '#ffffff',
        pointBorderColor: '#f59e0b',
        pointBorderWidth: 2,
        pointHoverBackgroundColor: '#f59e0b',
        pointHoverBorderColor: '#ffffff',
        pointHoverBorderWidth: 2,
        fill: false,
        tension: 0.35,
      },
    ],
  }), [points])

  const options = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: 'index',
      intersect: false,
    },
    plugins: {
      legend: {
        position: 'top',
        align: 'end',
        labels: {
          usePointStyle: true,
          pointStyle: 'circle',
          boxWidth: 8,
          boxHeight: 8,
          padding: 24,
          font: {
            family: 'Inter, system-ui, -apple-system, sans-serif',
            size: 12,
            weight: '500',
          },
          color: '#475569',
        },
      },
      tooltip: {
        enabled: true,
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
        titleColor: '#ffffff',
        titleFont: {
          family: 'Inter, system-ui, -apple-system, sans-serif',
          size: 13,
          weight: '600',
        },
        bodyColor: '#e2e8f0',
        bodyFont: {
          family: 'Inter, system-ui, -apple-system, sans-serif',
          size: 12,
        },
        padding: 12,
        cornerRadius: 8,
        borderColor: 'rgba(255, 255, 255, 0.1)',
        borderWidth: 1,
        usePointStyle: true,
        boxWidth: 8,
        boxHeight: 8,
        boxPadding: 4,
        callbacks: {
          label: function (context) {
            let label = context.dataset.label || ''
            if (label) {
              label += ': '
            }
            if (context.parsed.y !== null) {
              const val = context.parsed.y
              label += type === 'cost'
                ? formatAmount(val)
                : new Intl.NumberFormat('en-US').format(val)
            }
            return label
          },
        },
      },
    },
    scales: {
      y: {
        grid: {
          color: (context) => {
            if (context.tick && context.tick.value === 0) {
              return '#cbd5e1'
            }
            return '#f1f5f9'
          },
          lineWidth: (context) => {
            if (context.tick && context.tick.value === 0) {
              return 1.5
            }
            return 1
          },
        },
        border: {
          display: false,
        },
        ticks: {
          color: '#64748b',
          font: {
            family: 'Inter, system-ui, -apple-system, sans-serif',
            size: 11,
          },
          callback: function (value) {
            return type === 'cost'
              ? formatAmount(value)
              : new Intl.NumberFormat('en-US').format(value)
          },
          padding: 8,
        },
      },
      x: {
        grid: {
          display: false,
        },
        border: {
          display: false,
        },
        ticks: {
          color: '#64748b',
          font: {
            family: 'Inter, system-ui, -apple-system, sans-serif',
            size: 11,
          },
          padding: 8,
        },
      },
    },
  }), [type])

  return (
    <>
      <Row className="g-2 align-items-end mb-3">
        <Col xs="auto">
          <Form.Label className="mb-1 small">Series</Form.Label>
          <Form.Select size="sm" value={type} onChange={(e) => setType(e.target.value)}>
            {seriesOptions?.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </Form.Select>
        </Col>
        <Col xs="auto">
          <Form.Label className="mb-1 small">Period</Form.Label>
          <Form.Select size="sm" value={period} onChange={(e) => setPeriod(e.target.value)}>
            {periodOptions?.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </Form.Select>
        </Col>
        <Col xs="auto"><AppButton variant="soft-primary" size="sm" icon="solar:refresh-broken" loading={loading} onClick={run}>Run</AppButton></Col>
        {burn?.velocity != null && <Col xs="auto"><Badge bg="info">Velocity: {burn.velocity}</Badge></Col>}
      </Row>
      {points.length === 0 ? <InfoAlert variant="info" className="mb-0">No burn data. Run after logging progress on a baselined schedule.</InfoAlert> : (
        <div style={{ minHeight: 340 }}><Line data={data} options={options} height={340} /></div>
      )}
    </>
  )
}

// ── Prediction ──
const PredictionView = ({ scheduleId }) => {
  const [pred, setPred] = useState(null)
  const [milestones, setMilestones] = useState([])
  const [loading, setLoading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [p, m] = await Promise.all([
        forecastScheduleApi.completionPrediction(scheduleId).catch(() => null),
        forecastScheduleApi.milestonePredictions(scheduleId).catch(() => null),
      ])
      setPred(p?.data || p)
      setMilestones((m?.data || m)?.predictions || (m?.data || m)?.milestones || (Array.isArray(m) ? m : []))
    } catch (err) {
      showToast(err.message, 'danger')
    } finally {
      setLoading(false)
    }
  }, [scheduleId])

  useEffect(() => {
    load()
  }, [load])

  return (
    <>
      {loading ? <div className="text-center py-4 text-muted"><Spinner animation="border" size="sm" /></div> : (
        <>
          <Row className="g-3 mb-3">
            <Col md={4}><KpiStat label="Forecasted End" value={pred?.forecasted_end_date ? formatDate(pred.forecasted_end_date) : '—'} icon="solar:calendar-broken" variant="primary" /></Col>
            <Col md={4}><KpiStat label="SPI Method" value={pred?.method || '—'} icon="solar:test-tube-broken" variant="info" /></Col>
            <Col md={4}><KpiStat label="Confidence" value={pred?.confidence != null ? pred.confidence : '—'} icon="solar:shield-check-broken" variant="success" /></Col>
          </Row>
          <h6 className="fw-semibold d-flex align-items-center gap-2"><IconifyIcon icon="solar:flag-broken" className="text-primary" />Milestone slip predictions</h6>
          {milestones.length === 0 ? <span className="text-muted small">No milestone predictions.</span> : (
            <Table responsive bordered hover className="align-middle mb-0">
              <thead className="bg-light-subtle">
                <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
                  <th>Milestone</th>
                  <th className="text-center">Target</th>
                  <th className="text-center">Predicted</th>
                  <th className="text-center">Slip (d)</th>
                  <th className="text-center">Risk</th>
                </tr>
              </thead>
              <tbody>
                {milestones.map((m) => (
                  <tr key={m.id}>
                    <td>{m.milestone_name || m.milestone}</td>
                    <td className="small text-center">{m.target_date ? formatDate(m.target_date) : '—'}</td>
                    <td className="small text-center">{m.predicted_date ? formatDate(m.predicted_date) : '—'}</td>
                    <td className="text-center"><span className={Number(m.slip_days) > 0 ? 'text-danger fw-semibold' : 'text-success'}>{m.slip_days ?? 0}</span></td>
                    <td className="text-center"><Badge bg={m.risk_level === 'high' ? 'danger' : m.risk_level === 'medium' ? 'warning' : 'secondary'} className="text-capitalize">{m.risk_level || '—'}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </>
      )}
    </>
  )
}

// ── Delays ──
const DelaysView = ({ scheduleId, can, triggerConfirm }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const modal = useModal()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const d = await delayEventApi.list(scheduleId)
      setRows(d?.results || d || [])
    } catch (err) {
      showToast(err.message, 'danger')
    } finally {
      setLoading(false)
    }
  }, [scheduleId])

  useEffect(() => {
    load()
  }, [load])

  const remove = (r) => {
    triggerConfirm({
      actionName: 'Delete Delay Event',
      message: `Are you sure you want to delete this delay event?`,
      variant: 'danger',
      onConfirm: async () => {
        try {
          await delayEventApi.remove(r.id)
          showToast('Delay removed.', 'success')
          load()
        } catch (err) {
          showToast(err.message, 'danger')
        }
      }
    })
  }

  return (
    <>
      <div className="d-flex justify-content-end mb-2">
        {can.update && <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={modal.show}>Log Delay</AppButton>}
      </div>
      {loading ? <div className="text-muted small"><Spinner size="sm" animation="border" className="me-2" />Loading…</div> : rows.length === 0 ? <InfoAlert variant="info" className="mb-0">No delay events.</InfoAlert> : (
        <Table responsive bordered hover className="align-middle mb-0">
          <thead className="bg-light-subtle">
            <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
              <th>Task</th>
              <th>Type</th>
              <th className="text-center">Start Date</th>
              <th className="text-center">Expected Days</th>
              <th className="text-center">Actual Days</th>
              <th className="text-center">Critical</th>
              <th className="text-center">Status</th>
              {can.update && <th className="text-end">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.task_name || '—'}</td>
                <td className="text-capitalize">{(r.delay_type || '').replace(/_/g, ' ')}</td>
                <td className="small text-center">{r.start_date ? formatDate(r.start_date) : '—'}</td>
                <td className="text-center">{r.expected_days ?? '—'}</td>
                <td className="text-center">{r.actual_days ?? '—'}</td>
                <td className="text-center">{r.impact_on_critical ? <Badge bg="danger">Yes</Badge> : '—'}</td>
                <td className="text-center"><StatusBadge value={r.status} /></td>
                {can.update && (
                  <td className="text-end">
                    <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" onClick={() => remove(r)} />
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <DelayModal show={modal.open} onHide={modal.hide} scheduleId={scheduleId} onSuccess={load} />
    </>
  )
}

const DelayModal = ({ show, onHide, scheduleId, onSuccess }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) setForm({ delay_type: 'external', start_date: '', expected_days: '', description: '' })
  }, [show])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await delayEventApi.create({
        schedule: scheduleId,
        delay_type: form.delay_type,
        start_date: form.start_date || null,
        expected_days: form.expected_days === '' ? null : Number(form.expected_days),
        description: form.description,
      })
      showToast('Delay logged.', 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to log delay.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">Log Delay Event</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={6}>
              <Form.Label>Delay Type</Form.Label>
              <Form.Control value={form.delay_type} onChange={(e) => set('delay_type', e.target.value)} placeholder="e.g. weather, resource, external" />
            </Col>
            <Col md={6}>
              <Form.Label>Start Date</Form.Label>
              <Form.Control type="date" value={form.start_date} onChange={(e) => set('start_date', e.target.value)} />
            </Col>
            <Col md={6}>
              <Form.Label>Expected Days</Form.Label>
              <Form.Control type="number" value={form.expected_days} onChange={(e) => set('expected_days', e.target.value)} />
            </Col>
            <Col md={12}>
              <Form.Label>Description</Form.Label>
              <Form.Control as="textarea" rows={2} value={form.description} onChange={(e) => set('description', e.target.value)} />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <AppButton variant="soft-secondary" onClick={onHide} disabled={submitting} icon="solar:close-circle-broken">Cancel</AppButton>
          <AppButton variant="primary" type="submit" loading={submitting} icon="solar:diskette-broken">Save</AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

// ── Monte-Carlo ──
const MonteCarloView = ({ scheduleId, can, triggerConfirm }) => {
  const [sim, setSim] = useState(null)
  const [running, setRunning] = useState(false)
  const [loading, setLoading] = useState(false)
  const pollRef = useRef(null)

  const loadLatest = useCallback(async () => {
    setLoading(true)
    try {
      const d = await forecastScheduleApi.simulations(scheduleId)
      const runs = (d?.data || d)?.simulations || []
      setSim(runs[0] || null)
    } catch (err) {
      showToast(err.message, 'danger')
    } finally {
      setLoading(false)
    }
  }, [scheduleId])

  useEffect(() => {
    loadLatest()
    return () => clearTimeout(pollRef.current)
  }, [loadLatest])

  const poll = useCallback((id) => {
    pollRef.current = setTimeout(async () => {
      try {
        const d = await simulationApi.get(id)
        const run = d?.data || d
        setSim(run)
        if (run?.status === 'queued' || run?.status === 'running') poll(id)
        else {
          setRunning(false)
          if (run?.status === 'done' || run?.status === 'completed') showToast('Simulation complete.', 'success')
        }
      } catch {
        setRunning(false)
      }
    }, 2500)
  }, [])

  const simulate = () => {
    triggerConfirm({
      actionName: 'Run Monte-Carlo Simulation',
      message: 'Are you sure you want to run a probabilistic finish-date simulation (PERT 3-point, 1000 iterations) for this schedule?',
      variant: 'primary',
      onConfirm: async () => {
        setRunning(true)
        try {
          const d = await forecastScheduleApi.simulate(scheduleId, { iterations: 1000, method: 'pert_3point' })
          const run = d?.data || d
          setSim(run)
          showToast('Simulation queued…', 'info')
          poll(run.id)
        } catch (err) {
          showToast(err.message || 'Failed to start simulation.', 'danger')
          setRunning(false)
        }
      }
    })
  }

  const done = sim && (sim.status === 'done' || sim.status === 'completed')
  const base = sim?.p10_finish
  const chartData = useMemo(() => ({
    labels: ['P10', 'P50', 'P80', 'P90'],
    datasets: [{
      label: 'Days from P10',
      data: [0, daysBetween(base, sim?.p50_finish), daysBetween(base, sim?.p80_finish), daysBetween(base, sim?.p90_finish)],
      backgroundColor: ['#34d399', '#6366f1', '#f59e0b', '#f43f5e'],
      borderRadius: 6,
      borderWidth: 0,
      barPercentage: 0.5,
    }],
  }), [sim, base])

  const options = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        enabled: true,
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
        titleColor: '#ffffff',
        titleFont: {
          family: 'Inter, system-ui, -apple-system, sans-serif',
          size: 13,
          weight: '600',
        },
        bodyColor: '#e2e8f0',
        bodyFont: {
          family: 'Inter, system-ui, -apple-system, sans-serif',
          size: 12,
        },
        padding: 12,
        cornerRadius: 8,
        borderColor: 'rgba(255, 255, 255, 0.1)',
        borderWidth: 1,
        callbacks: {
          label: function (context) {
            let label = context.dataset.label || ''
            if (label) {
              label += ': '
            }
            if (context.parsed.y !== null) {
              label += context.parsed.y + ' days'
            }
            return label
          },
        },
      },
    },
    scales: {
      y: {
        title: {
          display: true,
          text: 'days later than P10',
          color: '#475569',
          font: {
            family: 'Inter, system-ui, -apple-system, sans-serif',
            size: 11,
            weight: '500',
          },
        },
        grid: {
          color: '#f1f5f9',
        },
        border: {
          display: false,
        },
        ticks: {
          color: '#64748b',
          font: {
            family: 'Inter, system-ui, -apple-system, sans-serif',
            size: 11,
          },
          callback: function (value) {
            return value + ' d'
          },
          padding: 8,
        },
      },
      x: {
        grid: {
          display: false,
        },
        border: {
          display: false,
        },
        ticks: {
          color: '#64748b',
          font: {
            family: 'Inter, system-ui, -apple-system, sans-serif',
            size: 12,
            weight: '500',
          },
          padding: 8,
        },
      },
    },
  }), [])

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <span className="text-muted small">Probabilistic finish-date distribution (PERT 3-point, 1000 iterations).</span>
        {can.simulate && <AppButton variant="primary" size="sm" icon="solar:dice-broken" loading={running} onClick={simulate}>Run Simulation</AppButton>}
      </div>
      {loading ? <div className="text-center py-4 text-muted"><Spinner animation="border" size="sm" /></div> : !sim ? (
        <InfoAlert variant="info" className="mb-0">No simulation yet. Run one to estimate P10/P50/P80/P90 finish dates.</InfoAlert>
      ) : !done ? (
        <InfoAlert variant="warning"><Spinner animation="border" size="sm" className="me-2" />Simulation <StatusBadge value={sim.status} /> — results appear here when it finishes.{sim.error_message && <div className="text-danger mt-1">{sim.error_message}</div>}</InfoAlert>
      ) : (
        <>
          <Row className="g-3 mb-3">
            <Col xs={6} md={3}><KpiStat label="P10 finish" value={sim.p10_finish ? formatDate(sim.p10_finish) : '—'} icon="solar:calendar-broken" variant="success" /></Col>
            <Col xs={6} md={3}><KpiStat label="P50 finish" value={sim.p50_finish ? formatDate(sim.p50_finish) : '—'} icon="solar:calendar-broken" variant="primary" /></Col>
            <Col xs={6} md={3}><KpiStat label="P80 finish" value={sim.p80_finish ? formatDate(sim.p80_finish) : '—'} icon="solar:calendar-broken" variant="warning" /></Col>
            <Col xs={6} md={3}><KpiStat label="P90 finish" value={sim.p90_finish ? formatDate(sim.p90_finish) : '—'} icon="solar:calendar-broken" variant="danger" /></Col>
          </Row>
          <div className="text-muted small mb-2">Mean: {sim.mean_finish ? formatDate(sim.mean_finish) : '—'} · Std dev: {sim.std_dev_days ?? '—'} days · {sim.iterations} iterations</div>
          <div style={{ minHeight: 280 }}><Bar data={chartData} options={options} height={280} /></div>
        </>
      )}
    </>
  )
}

export default ForecastTab
