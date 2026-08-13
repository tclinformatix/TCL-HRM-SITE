'use client'

import { useMemo } from 'react'
import InventoryChartCard from '@/app/(admin)/inventory-management/warehouse-management/components/dashboard/InventoryChartCard'
import RankedBarChart from '@/app/(admin)/inventory-management/warehouse-management/components/dashboard/RankedBarChart'
import { useChartTheme, CHART_FONT_FAMILY, moneyFormatter } from '@/components/dashboard/dashboardHelpers'

// Chart values arrive as raw numbers (the rest of the preview payload is
// pre-formatted server-side), so the decimals are decided here. Kept at 3 to
// match what the four ERP hubs have always shown; HRM's payroll money is 2dp,
// so its chart tooltips carry a trailing zero. Fixing that properly means the
// chart descriptor in `report_engine/sections.py` carrying its own precision,
// which is a contract change across both services.
const fmtMoney = moneyFormatter(3)

// Same categorical palette the PDF and Excel renderers use, so a report reads
// as one thing across the screen, the PDF and the workbook.
const PALETTE = ['#4E79A7', '#59A14F', '#E15759', '#F28E2B', '#B07AA1',
  '#76B7B2', '#EDC948', '#9C755F', '#FF9DA7', '#8CD17D']

const toRows = (section) => {
  const { chart, rows = [] } = section
  if (!chart) return []
  return rows
    .map((row) => ({
      label: String(row[chart.label_column] ?? '—'),
      value: Number(row[chart.value_column] ?? 0),
    }))
    .filter((row) => row.value > 0)
}

/**
 * ReportSectionChart — renders a section's chart descriptor on screen using the
 * module's existing Apex chart shells. Falls back to nothing when the data is
 * empty, exactly like the PDF renderer does. Shared by every report hub
 * (inventory, requisition, ...) — the chart shells it borrows from
 * warehouse-management are generic theming/rendering primitives, not
 * inventory-specific data.
 */
const ReportSectionChart = ({ section, height = 300 }) => {
  const { isDark, cardBg, labelColor, textColor } = useChartTheme()
  const chart = section?.chart
  const rows = useMemo(() => toRows(section || {}), [section])

  const donutConfig = useMemo(() => {
    if (!rows.length) return null
    const total = rows.reduce((sum, row) => sum + row.value, 0)
    return {
      series: rows.map((row) => row.value),
      options: {
        chart: { type: 'donut', fontFamily: CHART_FONT_FAMILY, background: 'transparent' },
        labels: rows.map((row) => row.label),
        colors: rows.map((_, i) => PALETTE[i % PALETTE.length]),
        theme: { mode: isDark ? 'dark' : 'light' },
        stroke: { show: true, width: 3, colors: [cardBg] },
        legend: { position: 'bottom', labels: { colors: labelColor }, fontFamily: CHART_FONT_FAMILY, fontSize: '12px', markers: { radius: 12 } },
        dataLabels: { enabled: true, formatter: (val) => `${Number(val).toFixed(1)}%`, style: { fontFamily: CHART_FONT_FAMILY, fontWeight: 'bold' }, dropShadow: { enabled: false } },
        tooltip: { y: { formatter: (val) => fmtMoney(val) } },
        plotOptions: {
          pie: {
            donut: {
              size: chart?.kind === 'pie' ? '0%' : '68%',
              labels: {
                show: chart?.kind !== 'pie',
                value: { show: true, fontSize: '16px', fontFamily: CHART_FONT_FAMILY, fontWeight: 'bold', color: textColor, formatter: (val) => fmtMoney(val) },
                total: { show: true, label: 'Total', color: labelColor, fontFamily: CHART_FONT_FAMILY, fontSize: '12px', fontWeight: 600, formatter: () => fmtMoney(total) },
              },
            },
          },
        },
      },
    }
  }, [rows, isDark, cardBg, labelColor, textColor, chart?.kind])

  if (!chart || !rows.length) return null

  // ApexCharts updates an existing instance in place when its props change, and
  // that path mishandles a swapped chart type or a different slice count — it
  // reads stale label/axis config and throws. Keying on the chart's identity
  // remounts it instead, so switching reports (or a filter changing the row
  // count) always builds a fresh chart.
  const chartKey = `${chart.kind}-${chart.label_column}-${chart.value_column}-${rows.length}`

  if (chart.kind === 'donut' || chart.kind === 'pie') {
    return (
      <InventoryChartCard
        key={chartKey}
        title={chart.title || section.header}
        icon="solar:pie-chart-2-broken"
        type="donut"
        options={donutConfig?.options}
        series={donutConfig?.series}
        height={height}
        hasData={Boolean(donutConfig)}
      />
    )
  }

  return (
    <RankedBarChart
      key={chartKey}
      title={chart.title || section.header}
      data={rows}
      color={PALETTE[0]}
      height={height}
    />
  )
}

export default ReportSectionChart
