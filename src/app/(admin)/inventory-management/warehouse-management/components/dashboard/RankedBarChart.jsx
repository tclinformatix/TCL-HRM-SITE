'use client'

import { useMemo } from 'react'
import InventoryChartCard from './InventoryChartCard'
import { useChartTheme, CHART_FONT_FAMILY, fmtMoney, fmtCompact } from './dashboardHelpers'

const DATA_LABEL_INSET = 10

const applyDataLabelInset = (chartContext) => {
  chartContext?.el
    ?.querySelectorAll('.apexcharts-datalabel')
    .forEach((label) => label.setAttribute('dx', DATA_LABEL_INSET))
}

/**
 * RankedBarChart — horizontal bars for a ranked distribution (top warehouses,
 * top categories, value by warehouse-type…). `data` is an array of
 * { label, value } already sorted descending.
 */
const RankedBarChart = ({
  title,
  icon = 'solar:ranking-broken',
  data = [],
  color = '#8b5cf6',
  height = 270,
  valueFormatter = fmtMoney,
  labelFormatter = fmtCompact,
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
            mounted: applyDataLabelInset,
            updated: applyDataLabelInset,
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
          style: { colors: ['#ffffff'], fontSize: '11px', fontFamily: CHART_FONT_FAMILY, fontWeight: 600 },
        },
        xaxis: { categories: rows.map((d) => d.label || 'Uncategorized'), labels: { style: { colors: labelColor, fontFamily: CHART_FONT_FAMILY }, formatter: (val) => labelFormatter(val) } },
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
    <InventoryChartCard
      title={title}
      icon={icon}
      type="bar"
      height={height}
      options={config?.options}
      series={config?.series}
      hasData={!!config}
      emptyText="No data to rank."
    />
  )
}

export default RankedBarChart
