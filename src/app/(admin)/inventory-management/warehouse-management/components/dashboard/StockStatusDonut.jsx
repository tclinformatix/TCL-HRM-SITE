'use client'

import { useMemo } from 'react'
import InventoryChartCard from './InventoryChartCard'
import { useChartTheme, CHART_FONT_FAMILY, STATUS_COLORS, STATUS_META, fmtMoney } from './dashboardHelpers'

/**
 * StockStatusDonut — value split across quality buckets (Available / Quarantine /
 * Rejected). Feeds on the `by_status` array returned by the dashboard endpoints.
 */
const StockStatusDonut = ({ byStatus = [], title = 'Stock Value by Status', height = 270 }) => {
  const { isDark, cardBg, labelColor, textColor } = useChartTheme()

  const rows = useMemo(
    () => (byStatus || []).filter((s) => Number(s.value) > 0),
    [byStatus]
  )

  const config = useMemo(() => {
    if (!rows.length) return null
    const series = rows.map((s) => Number(s.value))
    const labels = rows.map((s) => STATUS_META[s.stock_status]?.label || s.stock_status)
    const colors = rows.map((s) => STATUS_COLORS[s.stock_status] || '#6366f1')
    const total = series.reduce((a, b) => a + b, 0)

    return {
      series,
      options: {
        chart: { type: 'donut', fontFamily: CHART_FONT_FAMILY, background: 'transparent' },
        labels,
        colors,
        theme: { mode: isDark ? 'dark' : 'light' },
        stroke: { show: true, width: 3, colors: [cardBg] },
        legend: {
          position: 'bottom',
          labels: { colors: labelColor },
          fontFamily: CHART_FONT_FAMILY,
          fontSize: '13px',
          markers: { radius: 12 },
          // ApexCharts 3.53 treats donut values like named axis series while
          // highlighting a hovered legend item, causing undefined.toString().
          onItemHover: { highlightDataSeries: false },
        },
        dataLabels: { enabled: true, formatter: (val) => `${Number(val).toFixed(1)}%`, style: { fontFamily: CHART_FONT_FAMILY, fontWeight: 'bold' }, dropShadow: { enabled: false } },
        tooltip: { y: { formatter: (val) => fmtMoney(val) } },
        plotOptions: {
          pie: {
            donut: {
              size: '72%',
              labels: {
                show: true,
                value: { show: true, fontSize: '18px', fontFamily: CHART_FONT_FAMILY, fontWeight: 'bold', color: textColor, formatter: (val) => fmtMoney(val) },
                total: { show: true, label: 'Total Value', color: labelColor, fontFamily: CHART_FONT_FAMILY, fontSize: '12px', fontWeight: 600, formatter: () => fmtMoney(total) },
              },
            },
          },
        },
      },
    }
  }, [rows, isDark, cardBg, labelColor, textColor])

  return (
    <InventoryChartCard
      title={title}
      icon="solar:pie-chart-2-broken"
      type="donut"
      height={height}
      options={config?.options}
      series={config?.series}
      hasData={!!config}
      emptyText="No stock on hand."
    />
  )
}

export default StockStatusDonut
