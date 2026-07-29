'use client'

import { useMemo } from 'react'
import InventoryChartCard from './InventoryChartCard'
import { useChartTheme, CHART_FONT_FAMILY, fmtMoney, fmtCompact } from './dashboardHelpers'

/**
 * MovementTrendChart — monthly inbound vs outbound value from the `movement_trend`
 * series. Inbound (receipts, returns, adjustments-in) in green, outbound
 * (issues, transfers-out, adjustments-out) in red.
 */
const MovementTrendChart = ({ trend = [], title = 'Stock Movement Trend', metric = 'value', height = 270 }) => {
  const { isDark, labelColor, gridColor } = useChartTheme()

  const config = useMemo(() => {
    if (!trend || trend.length === 0) return null
    const categories = trend.map((t) => t.month)
    const inKey = metric === 'qty' ? 'in_qty' : 'in_value'
    const outKey = metric === 'qty' ? 'out_qty' : 'out_value'
    const inData = trend.map((t) => Number(t[inKey] || 0))
    const outData = trend.map((t) => Number(t[outKey] || 0))
    const hasAny = inData.some((v) => v > 0) || outData.some((v) => v > 0)
    if (!hasAny) return null

    return {
      series: [
        { name: 'Inbound', data: inData },
        { name: 'Outbound', data: outData },
      ],
      options: {
        chart: { type: 'area', fontFamily: CHART_FONT_FAMILY, toolbar: { show: false }, background: 'transparent', stacked: false },
        theme: { mode: isDark ? 'dark' : 'light' },
        colors: ['#10b981', '#ef4444'],
        dataLabels: { enabled: false },
        stroke: { curve: 'smooth', width: 2.5 },
        fill: { type: 'gradient', gradient: { shadeIntensity: 1, opacityFrom: 0.35, opacityTo: 0.05, stops: [0, 90, 100] } },
        xaxis: { categories, labels: { style: { colors: labelColor, fontFamily: CHART_FONT_FAMILY } } },
        yaxis: { labels: { style: { colors: labelColor, fontFamily: CHART_FONT_FAMILY }, formatter: (val) => fmtCompact(val) } },
        grid: { borderColor: gridColor, strokeDashArray: 5 },
        legend: { position: 'top', horizontalAlign: 'right', labels: { colors: labelColor }, fontFamily: CHART_FONT_FAMILY },
        tooltip: { shared: true, intersect: false, y: { formatter: (val) => (metric === 'qty' ? fmtCompact(val) : fmtMoney(val)) } },
      },
    }
  }, [trend, metric, isDark, labelColor, gridColor])

  return (
    <InventoryChartCard
      title={title}
      icon="solar:chart-2-broken"
      type="area"
      height={height}
      options={config?.options}
      series={config?.series}
      hasData={!!config}
      emptyText="No movements in the trailing period."
    />
  )
}

export default MovementTrendChart
