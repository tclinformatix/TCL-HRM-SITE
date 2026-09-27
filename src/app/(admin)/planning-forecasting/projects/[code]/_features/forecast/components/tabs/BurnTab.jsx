'use client'

import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { Row, Col, Form, Badge } from 'react-bootstrap'
import { Line } from 'react-chartjs-2'
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler } from 'chart.js'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import ChartPanel from '@/components/planning/ChartPanel'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { formatAmount, formatMoney } from '@/utils/numberFormatter'
import { forecastScheduleApi } from '../../utils/forecastApi'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler)

export default function BurnTab({ scheduleId, seriesOptions, periodOptions, projectCode }) {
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
              ? formatMoney(value)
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

  const seriesLabel = seriesOptions?.find((o) => String(o.value) === String(type))?.label || 'Burn'

  return (
    <>
      <Row className="g-2 align-items-end mb-3">
        <Col xs="auto" style={{ width: '180px' }}>
          <Form.Label className="mb-1 small">Series</Form.Label>
          <UniversalSearchableDropdown
            options={seriesOptions}
            value={type}
            onChange={(e) => setType(e.target.value)}
            showIcon={false}
            compact={true}
            hidePlaceholderOption
          />
        </Col>
        <Col xs="auto" style={{ width: '180px' }}>
          <Form.Label className="mb-1 small">Period</Form.Label>
          <UniversalSearchableDropdown
            options={periodOptions}
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            showIcon={false}
            compact={true}
            hidePlaceholderOption
          />
        </Col>
        <Col xs="auto">
          <AppButton variant="soft-primary" size="sm" icon="solar:refresh-broken" loading={loading} onClick={run}>Run</AppButton>
        </Col>
        {burn?.velocity != null && <Col xs="auto"><Badge bg="info">Velocity: {burn.velocity}</Badge></Col>}
      </Row>
      {points.length === 0 ? (
        <InfoAlert variant="info" className="mb-0">No burn data. Run after logging progress on a baselined schedule.</InfoAlert>
      ) : (
        <ChartPanel
          // The panel is hardcoded no longer: the series dropdown chooses
          // burn-down or burn-up, and a fixed "Burn-up" heading contradicted a
          // "Burn Down" selection -- and named the exported PNG/PDF wrongly too.
          title={`${seriesLabel} — planned vs actual`}
          subtitle={burn?.velocity != null ? `Velocity ${burn.velocity} · ${points.length} points` : `${points.length} points`}
          scope={projectCode}>
          <div style={{ minHeight: 340 }}><Line data={data} options={options} height={340} /></div>
        </ChartPanel>
      )}
    </>
  )
}
