'use client'

import { useState } from 'react'
import dynamic from 'next/dynamic'
import { Card, CardBody } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatCurrency } from '@/utils/numberFormatter'

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false })

/**
 * Where the money went, in one card — from the run totals and the run detail's `insights`.
 *
 *   - **Rings**: how much of gross reaches employees, how much of that has been paid, and
 *     how many people have been paid in full. Three shares at a glance, where the old pie
 *     showed one split that the pay-flow bar above already shows.
 *   - **By location**: each site's net pay, with the paid part filled in — which sites cost
 *     the most, and which are behind on being paid.
 *   - **Take-home spread**: how many people fall in each salary band. A band that suddenly
 *     fills or empties from one month to the next is the quickest sign a calculation went
 *     wrong for a group.
 */

const FONT = 'Outfit, Inter, sans-serif'
const RING_COLORS = ['#6366f1', '#22c55e', '#f59e0b']

export const compactTaka = (value) => {
  const num = parseFloat(value) || 0
  if (num >= 10000000) return `৳${(num / 10000000).toFixed(2)} Cr`
  if (num >= 100000) return `৳${(num / 100000).toFixed(2)} L`
  if (num >= 1000) return `৳${(num / 1000).toFixed(1)} K`
  return `৳${num.toFixed(0)}`
}

const share = (part, whole) => (whole > 0 ? Math.max(0, Math.min(100, (part / whole) * 100)) : 0)

const Heading = ({ icon, children, aside }) => (
  <div className="d-flex align-items-center justify-content-between mb-2">
    <div className="d-flex align-items-center gap-1 text-muted fs-11 fw-semibold text-uppercase"
      style={{ letterSpacing: '0.06em' }}>
      <IconifyIcon icon={icon} className="fs-14" />
      {children}
    </div>
    {aside}
  </div>
)

const Rings = ({ isDark, gross, net, paid, paidCount, employees, inDisbursement }) => {
  const rings = [
    { label: 'Reaches employees', value: share(net, gross), detail: `${compactTaka(net)} of ${compactTaka(gross)}` },
    ...(inDisbursement ? [
      { label: 'Paid out', value: share(paid, net), detail: `${compactTaka(paid)} of ${compactTaka(net)}` },
      { label: 'People paid in full', value: share(paidCount, employees), detail: `${paidCount} of ${employees}` },
    ] : []),
  ]
  const options = {
    chart: { type: 'radialBar', sparkline: { enabled: true }, fontFamily: FONT },
    colors: RING_COLORS.slice(0, rings.length),
    plotOptions: {
      radialBar: {
        hollow: { size: rings.length > 1 ? '38%' : '62%' },
        track: { background: isDark ? '#1e293b' : '#eef2ff', strokeWidth: '100%', margin: 4 },
        dataLabels: {
          name: { show: true, fontSize: '10px', color: isDark ? '#94a3b8' : '#64748b', offsetY: 16 },
          value: { show: true, fontSize: '15px', fontWeight: 700, offsetY: -10,
            color: isDark ? '#f8fafc' : '#1e293b', formatter: () => compactTaka(gross) },
          total: { show: true, label: 'Gross', color: isDark ? '#94a3b8' : '#64748b', fontSize: '10px',
            formatter: () => compactTaka(gross) },
        },
      },
    },
    stroke: { lineCap: 'round' },
    labels: rings.map((r) => r.label),
    tooltip: { enabled: false },
  }
  return (
    <div className="d-flex align-items-center gap-3">
      <div style={{ width: 150, flexShrink: 0 }}>
        <ReactApexChart key={`rings-${isDark}-${rings.length}`} options={options}
          series={rings.map((r) => Math.round(r.value * 10) / 10)} type="radialBar" height={160} />
      </div>
      <div className="d-flex flex-column gap-2 flex-grow-1 min-w-0">
        {rings.map((ring, index) => (
          <div key={ring.label} className="min-w-0">
            <div className="d-flex align-items-center gap-1 fs-12">
              <span className="rounded-circle flex-shrink-0" style={{ width: 8, height: 8, background: RING_COLORS[index] }} />
              <span className="text-muted text-truncate">{ring.label}</span>
              <span className="ms-auto fw-bold" style={{ color: RING_COLORS[index] }}>{ring.value.toFixed(1)}%</span>
            </div>
            <div className="fs-11 text-muted font-monospace ps-3">{ring.detail}</div>
          </div>
        ))}
        {!inDisbursement && (
          <div className="fs-11 text-muted">Payment rings appear once the run is approved.</div>
        )}
      </div>
    </div>
  )
}

const LOCATIONS_SHOWN = 5

const ByLocation = ({ rows, showPaid }) => {
  const [all, setAll] = useState(false)
  if (!rows?.length) return null
  const biggest = Math.max(...rows.map((r) => parseFloat(r.net) || 0), 1)
  const visible = all ? rows : rows.slice(0, LOCATIONS_SHOWN)
  return (
    <div>
      <Heading icon="solar:map-point-broken"
        aside={showPaid && (
          <span className="fs-11 text-muted d-flex align-items-center gap-2">
            <span className="d-inline-flex align-items-center gap-1"><span className="rounded-1 bg-success" style={{ width: 8, height: 8 }} />paid</span>
            <span className="d-inline-flex align-items-center gap-1"><span className="rounded-1 bg-primary-subtle" style={{ width: 8, height: 8 }} />owed</span>
          </span>
        )}>
        Net pay by location
      </Heading>
      <div className="d-flex flex-column gap-2">
        {visible.map((row) => {
          const net = parseFloat(row.net) || 0
          const paid = parseFloat(row.paid) || 0
          return (
            <div key={row.name} title={`${row.headcount} people · ${formatCurrency(net)} net · ${formatCurrency(paid)} paid`}>
              <div className="d-flex align-items-baseline gap-2 fs-12">
                <span className="text-body text-truncate fw-medium">{row.name}</span>
                <span className="text-muted fs-11 flex-shrink-0">{row.headcount}</span>
                <span className="ms-auto font-monospace fw-semibold flex-shrink-0">{compactTaka(net)}</span>
              </div>
              <div className="rounded-pill bg-body-secondary overflow-hidden mt-1" style={{ height: 6 }}>
                <div className="h-100 d-flex" style={{ width: `${share(net, biggest)}%` }}>
                  <div className={showPaid ? 'bg-success' : 'bg-primary'}
                    style={{ width: showPaid ? `${share(paid, net)}%` : '100%' }} />
                  {showPaid && <div className="bg-primary-subtle flex-grow-1" />}
                </div>
              </div>
            </div>
          )
        })}
      </div>
      {rows.length > LOCATIONS_SHOWN && (
        <button type="button" className="btn btn-link btn-sm p-0 mt-2 fs-12 text-decoration-none"
          onClick={() => setAll((v) => !v)}>
          {all ? 'Show fewer' : `Show all ${rows.length}`}
        </button>
      )}
    </div>
  )
}

const Spread = ({ bands, isDark }) => {
  const total = (bands || []).reduce((sum, b) => sum + b.headcount, 0)
  if (!total) return null
  const peak = bands.reduce((best, b) => (b.headcount > best.headcount ? b : best), bands[0])
  const muted = isDark ? '#475569' : '#c7d2fe'
  const options = {
    chart: { type: 'bar', toolbar: { show: false }, fontFamily: FONT, sparkline: { enabled: false } },
    plotOptions: {
      bar: { columnWidth: '64%', borderRadius: 5, borderRadiusApplication: 'end', distributed: true,
        dataLabels: { position: 'top' } },
    },
    colors: bands.map((b) => (b === peak ? '#6366f1' : muted)),
    dataLabels: {
      enabled: true, offsetY: -16, formatter: (v) => (v || ''),
      style: { fontSize: '10px', fontWeight: 600, colors: [isDark ? '#cbd5e1' : '#475569'] },
    },
    xaxis: {
      categories: bands.map((b) => b.label),
      labels: { style: { colors: isDark ? '#94a3b8' : '#64748b', fontSize: '10px' } },
      axisBorder: { show: false }, axisTicks: { show: false },
    },
    yaxis: { show: false, max: (max) => max * 1.25 },
    grid: { show: false, padding: { top: -10, bottom: -8, left: 0, right: 0 } },
    legend: { show: false },
    tooltip: {
      theme: isDark ? 'dark' : 'light',
      y: {
        title: { formatter: () => '' },
        formatter: (v, { dataPointIndex }) => `${v} people · ${formatCurrency(bands[dataPointIndex]?.net)} net`,
      },
    },
  }
  return (
    <div>
      <Heading icon="solar:chart-2-broken">Take-home spread</Heading>
      <div className="fs-12 text-muted">
        Most take home <span className="fw-semibold text-body">{peak.label}</span>
        {' '}— {Math.round((peak.headcount / total) * 100)}% of {total} people.
      </div>
      <ReactApexChart key={`spread-${isDark}`} options={options}
        series={[{ name: 'People', data: bands.map((b) => b.headcount) }]} type="bar" height={140} />
    </div>
  )
}

const MoneyInsightsCard = ({
  isDark, gross, net, paid, paidCount, employees, inDisbursement, insights,
}) => (
  <Card className="border-0 shadow-sm h-100">
    <CardBody className="d-flex flex-column gap-3">
      <Heading icon="solar:pie-chart-2-broken">Where the money went</Heading>
      {gross > 0 ? (
        <Rings isDark={isDark} gross={gross} net={net} paid={paid} paidCount={paidCount}
          employees={employees} inDisbursement={inDisbursement} />
      ) : (
        <div className="text-muted fs-13 text-center py-3">Nothing calculated yet.</div>
      )}
      {insights?.by_location?.length > 0 && (
        <>
          <hr className="my-0 opacity-10" />
          <ByLocation rows={insights.by_location} showPaid={inDisbursement} />
        </>
      )}
      {insights?.salary_bands?.some((b) => b.headcount) && (
        <>
          <hr className="my-0 opacity-10" />
          <Spread bands={insights.salary_bands} isDark={isDark} />
        </>
      )}
    </CardBody>
  </Card>
)

export default MoneyInsightsCard
