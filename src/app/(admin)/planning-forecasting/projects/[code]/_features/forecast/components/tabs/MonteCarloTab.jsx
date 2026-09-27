'use client'

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { Row, Col, Spinner } from 'react-bootstrap'
import { Bar } from 'react-chartjs-2'
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import KpiStat from '@/components/planning/KpiStat'
import ChartPanel from '@/components/planning/ChartPanel'
import StatusBadge from '@/components/planning/StatusBadge'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { useChartTheme } from '@/components/dashboard/dashboardHelpers'
import { forecastScheduleApi, simulationApi } from '../../utils/forecastApi'

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend)

const daysBetween = (a, b) => { if (!a || !b) return 0; return Math.round((new Date(b) - new Date(a)) / 86400000) }

export default function MonteCarloTab({ scheduleId, can, triggerConfirm, projectCode }) {
  // Gridlines and tick labels were pinned to light-mode slate, so in dark mode
  // the chart drew a near-white grid over a dark card.
  const { gridColor, labelColor } = useChartTheme()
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
          color: labelColor,
          font: {
            family: 'Inter, system-ui, -apple-system, sans-serif',
            size: 11,
            weight: '500',
          },
        },
        grid: {
          color: gridColor,
        },
        border: {
          display: false,
        },
        ticks: {
          color: labelColor,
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
          color: labelColor,
          font: {
            family: 'Inter, system-ui, -apple-system, sans-serif',
            size: 12,
            weight: '500',
          },
          padding: 8,
        },
      },
    },
  }), [gridColor, labelColor])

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
          <ChartPanel
            title="Monte Carlo — finish-date distribution"
            subtitle={`${sim.iterations} iterations · P50 ${sim.p50_finish ? formatDate(sim.p50_finish) : '—'}`}
            scope={projectCode}>
            <div style={{ minHeight: 280 }}><Bar data={chartData} options={options} height={280} /></div>
          </ChartPanel>
        </>
      )}
    </>
  )
}
