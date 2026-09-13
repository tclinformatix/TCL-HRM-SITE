'use client'

import { useMemo } from 'react'
import dynamic from 'next/dynamic'
import { Card, CardBody } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useChartTheme, CHART_ANIMATION, CHART_FONT_FAMILY } from './dashboardHelpers'

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false })

/**
 * GaugeCard — one ratio, as a radial dial with the figure in the middle.
 *
 * The shape the kit was missing. A donut answers "what is the mix" and a
 * `RateBar` answers "how much of the whole is each part"; neither answers
 * "how am I doing against a target", which is the question an attendance rate,
 * a leave balance or a pay estimate actually is. Drawing those as one-slice
 * donuts is what the workspace was doing, and a one-slice donut reads as a
 * broken chart.
 *
 * `value` is a percentage 0-100. Pass `null` for a ratio that is genuinely
 * undefined — a period that owed no working days has no attendance rate, and a
 * dial pinned at zero says "you attended nothing", which is a different and
 * untrue claim. Undefined renders as a flat track with an em dash.
 *
 * Domain-neutral: the caller supplies the colour and the caption, because what
 * counts as good is a domain matter. `thresholds` is offered for the common
 * case of "green above X, amber above Y, red below" so callers do not each
 * write that ladder.
 *
 * @param {number|null} value        0-100, or null for "not applicable"
 * @param {string}      label        what the dial measures
 * @param {string}      [display]    the big text; defaults to `value` as a percentage
 * @param {string}      [caption]    small text under the dial
 * @param {string}      [color]      hex; overrides `thresholds`
 * @param {Array}       [thresholds] [{min, color}] highest matching min wins
 * @param {number}      [height]
 * @param {ReactNode}   [footer]     supporting content below the dial
 */

const DEFAULT_THRESHOLDS = [
  { min: 0, color: '#ef4444' },
  { min: 60, color: '#f59e0b' },
  { min: 85, color: '#10b981' },
]

const UNDEFINED_COLOR = '#9ca3af'

const resolveColor = (value, color, thresholds) => {
  if (color) return color
  if (value === null || value === undefined) return UNDEFINED_COLOR
  const ladder = [...(thresholds || DEFAULT_THRESHOLDS)].sort((a, b) => a.min - b.min)
  return ladder.reduce((chosen, step) => (value >= step.min ? step.color : chosen), ladder[0]?.color)
}

const GaugeCard = ({
  value,
  label,
  display,
  caption,
  color,
  thresholds,
  icon,
  height = 210,
  headerRight = null,
  footer = null,
  bare = false,
  className = '',
}) => {
  const { isDark, cardBg, borderColor, labelColor, textColor } = useChartTheme()
  const known = value !== null && value !== undefined && Number.isFinite(Number(value))
  const resolved = resolveColor(known ? Number(value) : null, color, thresholds)

  const config = useMemo(() => ({
    // A dial always has a track to draw, so an unknown value renders as 0 with
    // the grey palette rather than as an empty card — the reader still sees the
    // measure exists, and the centre text says it is not applicable.
    series: [known ? Math.max(0, Math.min(100, Number(value))) : 0],
    options: {
      chart: {
        type: 'radialBar',
        fontFamily: CHART_FONT_FAMILY,
        background: 'transparent',
        sparkline: { enabled: true },
        animations: CHART_ANIMATION,
      },
      theme: { mode: isDark ? 'dark' : 'light' },
      colors: [resolved],
      stroke: { lineCap: 'round' },
      plotOptions: {
        radialBar: {
          hollow: { size: '64%', background: 'transparent' },
          track: {
            background: isDark ? '#1f2937' : '#f1f5f9',
            strokeWidth: '100%',
            margin: 6,
          },
          dataLabels: {
            name: {
              show: !!caption,
              offsetY: 22,
              color: labelColor,
              fontSize: '11px',
              fontFamily: CHART_FONT_FAMILY,
              fontWeight: 500,
            },
            value: {
              offsetY: -10,
              color: textColor,
              fontSize: '22px',
              fontFamily: CHART_FONT_FAMILY,
              fontWeight: 700,
              formatter: () => (display ?? (known ? `${Number(value).toFixed(1)}%` : '—')),
            },
          },
        },
      },
      labels: [caption || ''],
    },
  }), [value, known, display, caption, resolved, isDark, labelColor, textColor])

  const content = (
    <>
      <div className="d-flex align-items-center justify-content-between gap-2 mb-1">
        <span
          className="text-muted text-uppercase fw-semibold text-truncate d-flex align-items-center gap-1"
          style={{ fontSize: '0.64rem', letterSpacing: '0.05em' }}>
          {icon && <IconifyIcon icon={icon} style={{ width: 14, height: 14 }} />}
          {label}
        </span>
        {headerRight}
      </div>
      <div style={{ minHeight: height }}>
        <ReactApexChart
          options={config.options}
          series={config.series}
          type="radialBar"
          height={height}
        />
      </div>
      {footer && <div className="mt-1">{footer}</div>}
    </>
  )

  // `bare` drops the frame so several dials can sit in one card. Two dials in
  // two cards read as two unrelated measures; in one frame they read as the
  // pair of numbers that together say "where I stand", which is what they are.
  if (bare) return <div className={className}>{content}</div>

  return (
    <Card
      className={`border shadow-none rounded-4 h-100 mb-0 ${className}`}
      style={{ background: cardBg, borderColor }}>
      <CardBody className="p-3 d-flex flex-column">{content}</CardBody>
    </Card>
  )
}

export default GaugeCard
