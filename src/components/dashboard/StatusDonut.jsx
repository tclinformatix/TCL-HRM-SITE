'use client'

import { useMemo } from 'react'
import ChartCard from './ChartCard'
import { useChartTheme, CHART_ANIMATION, CHART_FONT_FAMILY, fmtAmount } from './dashboardHelpers'

/**
 * StatusDonut — a value split across labelled buckets, with the total in the
 * hole.
 *
 * `data` is `[{ label, value, color }]` already resolved by the caller: the
 * status vocabulary is a domain matter (Available/Quarantine/Rejected in
 * inventory, Active/Completed/In Arrears in loans), so this component takes
 * colours rather than owning a palette.
 */
const StatusDonut = ({
  data = [],
  title = 'By Status',
  icon = 'solar:pie-chart-2-broken',
  totalLabel = 'Total',
  height = 270,
  valueFormatter = fmtAmount,
  // The hole is ~40% of a card that is often a third of a row, so a figure
  // that reads fine in the legend can overflow the ring. Callers whose totals
  // run to nine figures pass a compact formatter here and keep the exact
  // amounts in the legend, where there is room for them.
  totalFormatter = null,
  emptyText = 'Nothing to show.',
  showDataLabels = true,
  legendShowsValues = false,
  footer = null,
  bare = false,
  className = '',
}) => {
  const { isDark, cardBg, labelColor, textColor } = useChartTheme()

  const rows = useMemo(() => (data || []).filter((row) => Number(row.value) > 0), [data])

  const config = useMemo(() => {
    if (!rows.length) return null
    const series = rows.map((row) => Number(row.value))
    const total = series.reduce((sum, value) => sum + value, 0)

    return {
      series,
      options: {
        chart: {
          type: 'donut',
          fontFamily: CHART_FONT_FAMILY,
          background: 'transparent',
          animations: CHART_ANIMATION,
        },
        labels: rows.map((row) => row.label),
        colors: rows.map((row) => row.color || '#6366f1'),
        theme: { mode: isDark ? 'dark' : 'light' },
        stroke: { show: true, width: 3, colors: [cardBg] },
        legend: {
          position: 'bottom',
          labels: { colors: labelColor },
          fontFamily: CHART_FONT_FAMILY,
          fontSize: '13px',
          markers: { radius: 12 },
          itemMargin: { horizontal: 8, vertical: 2 },
          // Putting the value in the legend is what lets a caller turn the in-arc
          // labels off without losing the numbers.
          ...(legendShowsValues
            ? {
                formatter: (label, opts) => {
                  const value = opts.w.globals.series[opts.seriesIndex]
                  const sum = opts.w.globals.series.reduce((a, b) => a + b, 0)
                  const share = sum ? Math.round((value / sum) * 100) : 0
                  return `${label} ${valueFormatter(value)} (${share}%)`
                },
              }
            : {}),
        },
        // A one-percent slice has no room for a label inside it: ApexCharts pushes
        // it past the arc and the card clips it. Callers with thin slices turn
        // these off and read the numbers from the legend instead.
        dataLabels: {
          enabled: showDataLabels,
          formatter: (val) => `${Number(val).toFixed(1)}%`,
          style: { fontFamily: CHART_FONT_FAMILY, fontWeight: 'bold' },
          dropShadow: { enabled: false },
        },
        tooltip: { y: { formatter: (val) => valueFormatter(val) } },
        plotOptions: {
          pie: {
            donut: {
              size: '72%',
              labels: {
                show: true,
                value: {
                  show: true,
                  fontSize: '18px',
                  fontFamily: CHART_FONT_FAMILY,
                  fontWeight: 'bold',
                  color: textColor,
                  formatter: (val) => valueFormatter(val),
                },
                total: {
                  show: true,
                  label: totalLabel,
                  color: labelColor,
                  fontFamily: CHART_FONT_FAMILY,
                  fontSize: '12px',
                  fontWeight: 600,
                  formatter: () => (totalFormatter || valueFormatter)(total),
                },
              },
            },
          },
        },
      },
    }
  }, [rows, isDark, cardBg, labelColor, textColor, totalLabel, valueFormatter,
      totalFormatter, showDataLabels, legendShowsValues])

  return (
    <ChartCard
      title={title}
      icon={icon}
      type="donut"
      height={height}
      options={config?.options}
      series={config?.series}
      hasData={!!config}
      emptyText={emptyText}
      footer={footer}
      bare={bare}
      className={className}
    />
  )
}

export default StatusDonut
