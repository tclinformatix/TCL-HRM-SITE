'use client'

import { useMemo } from 'react'
import ChartCard from './ChartCard'
import { useChartTheme, CHART_FONT_FAMILY, fmtAmount, fmtCompact } from './dashboardHelpers'

const DATA_LABEL_INSET = 10

// Bars whose value is tiny relative to the axis max render their label past
// the bar's right edge, on the card background rather than on `color` fill.
// White text there is invisible in light mode (and low-contrast in dark
// mode), so measure each label against its own bar and fall back to the
// theme's text color whenever the label doesn't actually fit inside the bar.
const applyDataLabelContrast = (chartContext, labelColor) => {
  const el = chartContext?.el
  if (!el) return
  const bars = el.querySelectorAll('.apexcharts-bar-area')
  const labels = el.querySelectorAll('.apexcharts-datalabel')
  bars.forEach((bar, i) => {
    const label = labels[i]
    if (!label) return
    label.setAttribute('dx', DATA_LABEL_INSET)
    const barBox = bar.getBBox()
    const labelBox = label.getBBox()
    const fitsInsideBar = labelBox.width + DATA_LABEL_INSET + 4 <= barBox.width
    label.setAttribute('fill', fitsInsideBar ? '#ffffff' : labelColor)
  })
}

/**
 * RankedBarChart — horizontal bars for a ranked distribution (top warehouses,
 * exposure by department, outstanding by loan type…). `data` is an array of
 * `{ label, value }` already sorted descending.
 *
 * `valueFormatter` defaults to 2-decimal money; inventory passes its own
 * 3-decimal formatter, because decimal places are a domain decision.
 */
const RankedBarChart = ({
  title,
  icon = 'solar:ranking-broken',
  data = [],
  color = '#8b5cf6',
  height = 270,
  valueFormatter = fmtAmount,
  labelFormatter = fmtCompact,
  emptyText = 'No data to rank.',
}) => {
  const { isDark, labelColor, gridColor } = useChartTheme()

  const config = useMemo(() => {
    const rows = (data || []).filter((d) => Number(d.value) > 0)
    if (!rows.length) return null
    return {
      series: [{ name: 'Value', data: rows.map((d) => Number(d.value)) }],
      options: {
        chart: {
          type: 'bar',
          fontFamily: CHART_FONT_FAMILY,
          toolbar: { show: false },
          background: 'transparent',
          events: {
            // `mounted` fires before the bar-grow animation finishes, when
            // every bar still measures near-zero width — use `animationEnd`
            // so the fit check runs against each bar's final width.
            animationEnd: (ctx) => applyDataLabelContrast(ctx, labelColor),
            updated: (ctx) => applyDataLabelContrast(ctx, labelColor),
          },
        },
        theme: { mode: isDark ? 'dark' : 'light' },
        colors: [color],
        plotOptions: {
          bar: {
            horizontal: true,
            barHeight: '55%',
            borderRadius: 6,
            dataLabels: { position: 'bottom' },
          },
        },
        dataLabels: {
          enabled: true,
          formatter: (val) => labelFormatter(val),
          textAnchor: 'start',
          // ApexCharts removes offsetX when the label is wider than the
          // offset. Anchor at the bar origin and apply a fixed SVG inset.
          offsetX: 0,
          style: { colors: ['#ffffff'], fontSize: '12px', fontFamily: CHART_FONT_FAMILY, fontWeight: 600 },
        },
        xaxis: {
          categories: rows.map((d) => d.label || 'Uncategorized'),
          labels: {
            style: { colors: labelColor, fontFamily: CHART_FONT_FAMILY },
            formatter: (val) => labelFormatter(val),
          },
        },
        // `axisBorder` is spelled out because ApexCharts reads
        // `yaxis[0].axisBorder.width.toString()` unconditionally for horizontal
        // bars. It is normally supplied by the defaults, but an in-place
        // updateOptions() replaces this object wholesale — leaving `width`
        // undefined and throwing "Cannot read properties of undefined".
        yaxis: {
          axisBorder: { show: false, color: '#e0e0e0', width: 1, offsetX: 0, offsetY: 0 },
          labels: { style: { colors: labelColor, fontFamily: CHART_FONT_FAMILY, fontWeight: 500 } },
        },
        grid: { borderColor: gridColor, strokeDashArray: 5 },
        tooltip: { y: { formatter: (val) => valueFormatter(val) } },
      },
    }
  }, [data, color, isDark, labelColor, gridColor, valueFormatter, labelFormatter])

  return (
    <ChartCard
      title={title}
      icon={icon}
      type="bar"
      height={height}
      options={config?.options}
      series={config?.series}
      hasData={!!config}
      emptyText={emptyText}
    />
  )
}

export default RankedBarChart
