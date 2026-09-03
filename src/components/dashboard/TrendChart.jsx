'use client'

import { useMemo } from 'react'
import ChartCard from './ChartCard'
import { useChartTheme, CHART_FONT_FAMILY, fmtAmount, fmtCompact } from './dashboardHelpers'

/**
 * TrendChart — one or more series over a shared category axis, as smooth
 * gradient areas.
 *
 * `series` is `[{ name, data, color }]`; `categories` labels the x-axis. The
 * card renders its empty state when every series is flat zero, so an all-zero
 * month does not draw a chart that looks like missing data.
 *
 * `maxXLabels` caps how many category labels are drawn. ApexCharts will happily
 * render one label per point, which turns a 30-day daily series in a
 * third-of-a-row card into an unreadable smear of overlapping dates.
 */
const TrendChart = ({
  title,
  icon = 'solar:chart-2-broken',
  categories = [],
  series = [],
  height = 270,
  type = 'area',
  valueFormatter = fmtAmount,
  axisFormatter = fmtCompact,
  emptyText = 'No activity in this period.',
  maxXLabels = 8,
}) => {
  const { isDark, labelColor, gridColor } = useChartTheme()

  const config = useMemo(() => {
    if (!categories.length || !series.length) return null
    const hasAny = series.some((entry) => (entry.data || []).some((value) => Number(value) > 0))
    if (!hasAny) return null

    return {
      series: series.map((entry) => ({
        name: entry.name,
        data: (entry.data || []).map((value) => Number(value || 0)),
      })),
      options: {
        chart: {
          type,
          fontFamily: CHART_FONT_FAMILY,
          toolbar: { show: false },
          background: 'transparent',
          stacked: false,
        },
        theme: { mode: isDark ? 'dark' : 'light' },
        colors: series.map((entry) => entry.color || '#6366f1'),
        dataLabels: { enabled: false },
        stroke: { curve: 'smooth', width: 2.5 },
        fill: {
          type: 'gradient',
          gradient: { shadeIntensity: 1, opacityFrom: 0.35, opacityTo: 0.05, stops: [0, 90, 100] },
        },
        xaxis: {
          categories,
          tickAmount: Math.min(categories.length, maxXLabels),
          labels: {
            style: { colors: labelColor, fontFamily: CHART_FONT_FAMILY },
            rotate: 0,
            hideOverlappingLabels: true,
            trim: false,
          },
        },
        yaxis: {
          labels: {
            style: { colors: labelColor, fontFamily: CHART_FONT_FAMILY },
            formatter: (val) => axisFormatter(val),
          },
        },
        grid: { borderColor: gridColor, strokeDashArray: 5 },
        legend: {
          position: 'top',
          horizontalAlign: 'right',
          labels: { colors: labelColor },
          fontFamily: CHART_FONT_FAMILY,
        },
        tooltip: { shared: true, intersect: false, y: { formatter: (val) => valueFormatter(val) } },
      },
    }
  }, [categories, series, type, isDark, labelColor, gridColor, valueFormatter, axisFormatter, maxXLabels])

  return (
    <ChartCard
      title={title}
      icon={icon}
      type={type}
      height={height}
      options={config?.options}
      series={config?.series}
      hasData={!!config}
      emptyText={emptyText}
    />
  )
}

export default TrendChart
