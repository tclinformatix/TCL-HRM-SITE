'use client'

import { useMemo } from 'react'
import ChartCard from './ChartCard'
import { useChartTheme, CHART_FONT_FAMILY, fmtAmount } from './dashboardHelpers'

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
  emptyText = 'Nothing to show.',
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
        chart: { type: 'donut', fontFamily: CHART_FONT_FAMILY, background: 'transparent' },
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
        },
        dataLabels: {
          enabled: true,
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
                  formatter: () => valueFormatter(total),
                },
              },
            },
          },
        },
      },
    }
  }, [rows, isDark, cardBg, labelColor, textColor, totalLabel, valueFormatter])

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
    />
  )
}

export default StatusDonut
