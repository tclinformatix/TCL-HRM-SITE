'use client'

import { useMemo } from 'react'
import InventoryChartCard from '@/app/(admin)/inventory-management/warehouse-management/components/dashboard/InventoryChartCard'
import RankedBarChart from '@/app/(admin)/inventory-management/warehouse-management/components/dashboard/RankedBarChart'
import { useChartTheme, CHART_FONT_FAMILY, fmtCompact, fmtInt, fmtPercent, moneyFormatter } from '@/components/dashboard/dashboardHelpers'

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

// The cumulative curve reads as an overlay, not as another category, so it uses
// the renderers' danger accent rather than the next palette slot — the same
// choice `build_pareto` makes for the PDF.
const CUMULATIVE_COLOR = '#E15759'

// Grey, so the aggregated remainder of a donut reads as "the rest" rather than
// as one more category competing with the named slices.
const OTHERS_COLOR = '#6c757d'
const OTHERS_LABEL = 'Others'

// Every chart caps how much it will draw, mirroring the `limit` its builder in
// `report_engine/charts.py` uses. Without a cap a wide result set (24 projects,
// 20 categories) is squeezed into the same box until the labels collide and the
// donut is all legend — the paired table is what carries the full list.
const PARETO_LIMIT = 15
const LINE_POINTS = 60
const RANKED_BAR_LIMIT = 12
const DONUT_SLICES = 8

// A ranked bar chart grows downward instead of compressing: `height` is the
// floor, and each bar is guaranteed its own band.
const BAR_BAND = 26
const BAR_CHROME = 90

// Mirrors `_pairs` in `report_engine.charts`. `positiveOnly` is about what the
// shape can express, not about the data: a donut slice or a cumulative
// percentage of a negative number is meaningless, but a negative *bar* is
// often the whole point — a loss-making project's margin, an overspent budget.
// Filtering those out rendered no chart at all on exactly the portfolio that
// most needed one. Zeros are dropped either way; the paired table still lists
// the row.
const toRows = (section, { positiveOnly = true } = {}) => {
  const { chart, rows = [] } = section
  if (!chart) return []
  return rows
    .map((row) => ({
      label: String(row[chart.label_column] ?? '—'),
      value: Number(row[chart.value_column] ?? 0),
    }))
    .filter((row) => (positiveOnly ? row.value > 0 : row.value !== 0))
}

// Largest first, then the top `limit`. `_pairs` in the PDF builders sorts by
// magnitude before it truncates for the same reason: a truncated chart has to
// show the rows that matter, whatever order the query happened to return.
const topRows = (rows, limit) =>
  (rows.length <= limit
    ? rows
    : [...rows].sort((a, b) => Math.abs(b.value) - Math.abs(a.value)).slice(0, limit))

// The donut keeps its leading slices and folds the tail into one `Others` slice
// rather than dropping it, so the centre total still equals the table's total.
// (The PDF's `build_donut` truncates instead — it has no legend to blow out and
// no running total drawn in the middle.)
const withOthers = (rows, limit) => {
  if (rows.length <= limit + 1) return rows
  const sorted = [...rows].sort((a, b) => b.value - a.value)
  const head = sorted.slice(0, limit)
  const tail = sorted.slice(limit)
  return [...head, {
    label: `${OTHERS_LABEL} (${tail.length})`,
    value: tail.reduce((sum, row) => sum + row.value, 0),
    isOthers: true,
  }]
}

// A multi-series descriptor (`stacked_bar`, `grouped_bar`) names its measures in
// `chart.series` and leaves `value_column` null — the PDF and Excel renderers
// both read it that way. `series` arrives as [key, label] pairs (Python tuples
// over JSON); objects are accepted too so a future descriptor shape still works.
const toSeries = (chart) =>
  (chart?.series || [])
    .map((entry) => (Array.isArray(entry) ? { key: entry[0], label: entry[1] } : entry))
    .filter((entry) => entry?.key)

const isMultiSeries = (chart) => Boolean(chart) && !chart.value_column && toSeries(chart).length > 0

// Chart values are raw numbers, so the tooltip has to pick its own precision.
// The section's own column definitions already carry the server's format for
// each measure, so a count series reads as `62`, not `62.000`.
const columnFormatter = (section, keys) => {
  const columns = section?.columns || []
  const allInts = keys.every((key) => columns.find((column) => column.key === key)?.fmt === 'int')
  return allInts ? fmtInt : fmtMoney
}

// Keep a category whenever any of its measures is non-zero — a period with
// approvals but no rejections is exactly what the chart is there to show. Only
// an all-zero row is dropped, matching `build_grouped_bar` in the PDF renderer.
const toSeriesRows = (section) => {
  const { chart, rows = [] } = section
  const series = toSeries(chart)
  if (!series.length) return null
  const kept = rows.filter((row) => series.some((entry) => Number(row[entry.key] ?? 0) !== 0))
  if (!kept.length) return null
  return {
    categories: kept.map((row) => String(row[chart.label_column] ?? '—')),
    series: series.map((entry) => ({
      name: entry.label || entry.key,
      data: kept.map((row) => Number(row[entry.key] ?? 0)),
    })),
    definitions: series,
  }
}

// A trend line keeps every period, zeros included — a month with no value is
// part of the shape, not an absent category. (`toRows`' `value > 0` filter is
// right for a donut or a ranked bar and wrong here.) Dense ranges are thinned
// by even sampling, exactly as `build_line` does.
const toLine = (section) => {
  const { chart, rows = [] } = section
  if (!chart?.value_column) return null
  let points = rows.map((row) => ({
    label: String(row[chart.label_column] ?? '—'),
    value: Number(row[chart.value_column] ?? 0),
  }))
  if (points.length < 2) return null
  if (points.length > LINE_POINTS) {
    const step = points.length / LINE_POINTS
    points = Array.from({ length: LINE_POINTS }, (_, i) => points[Math.floor(i * step)])
  }
  return { categories: points.map((p) => p.label), values: points.map((p) => p.value) }
}

// Pareto pairs the ranked value bars with the cumulative-% curve. The curve's
// column is not part of the `chart()` signature — the PDF reads it off the row
// under a conventional name, so this falls back the same way.
const toPareto = (section) => {
  const { chart, rows = [] } = section
  if (!chart?.value_column) return null
  const cumulativeKey = chart.cumulative_column || 'cumulative_pct'
  const kept = rows
    .filter((row) => Number(row[chart.value_column] ?? 0) > 0)
    .slice(0, PARETO_LIMIT)
  if (kept.length < 2) return null
  return {
    categories: kept.map((row) => String(row[chart.label_column] ?? '—')),
    values: kept.map((row) => Number(row[chart.value_column] ?? 0)),
    cumulative: kept.map((row) => Number(row[cumulativeKey] ?? 0)),
  }
}

// Line and pareto need two points to draw anything; below that the chart
// renders nothing, so the caller must not reserve a column for it.
export const chartCanPlot = (section) => {
  const kind = section?.chart?.kind
  if (kind === 'line') return Boolean(toLine(section))
  if (kind === 'pareto') return Boolean(toPareto(section))
  return true
}

/**
 * ReportSectionChart — renders a section's chart descriptor on screen using the
 * module's existing Apex chart shells. Falls back to nothing when the data is
 * empty, exactly like the PDF renderer does. Shared by every report hub
 * (inventory, requisition, ...) — the chart shells it borrows from
 * warehouse-management are generic theming/rendering primitives, not
 * inventory-specific data.
 *
 * Covers every kind in `report_engine.charts.BUILDERS`: donut / pie, bar,
 * stacked_bar / grouped_bar, line and pareto. Each one mirrors its PDF builder's
 * data handling (which rows are dropped, how many are kept) so a chart reads the
 * same on screen as it does in the export.
 */
const ReportSectionChart = ({ section, height = 300 }) => {
  const { isDark, cardBg, labelColor, textColor, gridColor } = useChartTheme()
  const chart = section?.chart
  const rows = useMemo(() => toRows(section || {}), [section])

  const seriesConfig = useMemo(() => {
    if (!isMultiSeries(chart)) return null
    const data = toSeriesRows(section || {})
    if (!data) return null
    const format = columnFormatter(section, data.definitions.map((entry) => entry.key))
    return {
      series: data.series,
      categories: data.categories,
      options: {
        chart: {
          type: 'bar',
          stacked: chart.kind === 'stacked_bar',
          fontFamily: CHART_FONT_FAMILY,
          toolbar: { show: false },
          background: 'transparent',
        },
        theme: { mode: isDark ? 'dark' : 'light' },
        colors: data.series.map((_, i) => PALETTE[i % PALETTE.length]),
        plotOptions: { bar: { horizontal: false, columnWidth: '60%', borderRadius: 4 } },
        dataLabels: { enabled: false },
        stroke: { show: true, width: 2, colors: ['transparent'] },
        xaxis: {
          categories: data.categories,
          labels: {
            rotate: -35,
            hideOverlappingLabels: true,
            trim: true,
            style: { colors: labelColor, fontFamily: CHART_FONT_FAMILY, fontSize: '11px' },
          },
        },
        yaxis: {
          labels: {
            style: { colors: labelColor, fontFamily: CHART_FONT_FAMILY },
            formatter: (val) => format(val),
          },
        },
        grid: { borderColor: gridColor, strokeDashArray: 5 },
        legend: {
          position: 'bottom',
          labels: { colors: labelColor },
          fontFamily: CHART_FONT_FAMILY,
          fontSize: '12px',
          markers: { radius: 12 },
        },
        tooltip: { shared: true, intersect: false, y: { formatter: (val) => format(val) } },
      },
    }
  }, [section, chart, isDark, labelColor, gridColor])

  const lineConfig = useMemo(() => {
    if (chart?.kind !== 'line') return null
    const data = toLine(section || {})
    if (!data) return null
    const format = columnFormatter(section, [chart.value_column])
    return {
      categories: data.categories,
      series: [{ name: chart.title || 'Value', data: data.values }],
      options: {
        chart: {
          type: 'line',
          fontFamily: CHART_FONT_FAMILY,
          toolbar: { show: false },
          background: 'transparent',
          zoom: { enabled: false },
        },
        theme: { mode: isDark ? 'dark' : 'light' },
        colors: [PALETTE[0]],
        stroke: { curve: 'smooth', width: 2.5 },
        // Markers crowd into a solid band once the range is long, so they are
        // only drawn while each point still has room of its own.
        markers: { size: data.categories.length > 20 ? 0 : 4, hover: { size: 6 } },
        dataLabels: { enabled: false },
        xaxis: {
          categories: data.categories,
          tickAmount: Math.min(8, data.categories.length - 1),
          labels: {
            rotate: -35,
            hideOverlappingLabels: true,
            trim: true,
            style: { colors: labelColor, fontFamily: CHART_FONT_FAMILY, fontSize: '11px' },
          },
          axisTicks: { show: false },
        },
        yaxis: {
          labels: {
            style: { colors: labelColor, fontFamily: CHART_FONT_FAMILY },
            formatter: (val) => fmtCompact(val),
          },
        },
        grid: { borderColor: gridColor, strokeDashArray: 5 },
        tooltip: { y: { formatter: (val) => format(val) } },
      },
    }
  }, [section, chart, isDark, labelColor, gridColor])

  const paretoConfig = useMemo(() => {
    if (chart?.kind !== 'pareto') return null
    const data = toPareto(section || {})
    if (!data) return null
    const format = columnFormatter(section, [chart.value_column])
    return {
      categories: data.categories,
      series: [
        { name: 'Value', type: 'column', data: data.values },
        { name: 'Cumulative %', type: 'line', data: data.cumulative.map((v) => Number(v.toFixed(1))) },
      ],
      options: {
        chart: {
          type: 'line',
          fontFamily: CHART_FONT_FAMILY,
          toolbar: { show: false },
          background: 'transparent',
          zoom: { enabled: false },
        },
        theme: { mode: isDark ? 'dark' : 'light' },
        colors: [PALETTE[0], CUMULATIVE_COLOR],
        stroke: { width: [0, 2.5], curve: 'smooth' },
        plotOptions: { bar: { columnWidth: '60%', borderRadius: 4 } },
        dataLabels: { enabled: false },
        markers: { size: 0, hover: { size: 5 } },
        xaxis: {
          categories: data.categories,
          labels: {
            rotate: -35,
            hideOverlappingLabels: true,
            trim: true,
            maxHeight: 90,
            style: { colors: labelColor, fontFamily: CHART_FONT_FAMILY, fontSize: '11px' },
          },
          axisTicks: { show: false },
        },
        // The curve is a percentage and the bars are a value — they only share a
        // frame, never a scale, so the cumulative axis is pinned to 0-100 on the
        // right rather than being auto-fitted against the bars.
        yaxis: [
          {
            labels: {
              style: { colors: labelColor, fontFamily: CHART_FONT_FAMILY },
              formatter: (val) => fmtCompact(val),
            },
          },
          {
            opposite: true,
            min: 0,
            max: 100,
            tickAmount: 4,
            labels: {
              style: { colors: CUMULATIVE_COLOR, fontFamily: CHART_FONT_FAMILY },
              formatter: (val) => `${Math.round(val)}%`,
            },
          },
        ],
        grid: { borderColor: gridColor, strokeDashArray: 5 },
        legend: {
          position: 'bottom',
          labels: { colors: labelColor },
          fontFamily: CHART_FONT_FAMILY,
          fontSize: '12px',
          markers: { radius: 12 },
        },
        tooltip: {
          shared: true,
          intersect: false,
          y: [{ formatter: (val) => format(val) }, { formatter: (val) => fmtPercent(val) }],
        },
      },
    }
  }, [section, chart, isDark, labelColor, gridColor])

  const donutRows = useMemo(() => withOthers(rows, DONUT_SLICES), [rows])

  const donutConfig = useMemo(() => {
    if (!donutRows.length) return null
    // The tail is folded in, never dropped, so this is still the table's total.
    const total = donutRows.reduce((sum, row) => sum + row.value, 0)
    return {
      series: donutRows.map((row) => row.value),
      options: {
        chart: { type: 'donut', fontFamily: CHART_FONT_FAMILY, background: 'transparent' },
        labels: donutRows.map((row) => row.label),
        colors: donutRows.map((row, i) => (row.isOthers ? OTHERS_COLOR : PALETTE[i % PALETTE.length])),
        theme: { mode: isDark ? 'dark' : 'light' },
        stroke: { show: true, width: 3, colors: [cardBg] },
        // Category names run long ("P & M (Plant, Equipment, Machineries and Tools)")
        // and a couple of them alone would wrap the legend past the donut. The
        // formatter only shortens the legend text — tooltips still read the full
        // name, and the table beside the chart always spells it out.
        legend: {
          position: 'bottom',
          labels: { colors: labelColor },
          fontFamily: CHART_FONT_FAMILY,
          fontSize: '12px',
          markers: { radius: 12 },
          formatter: (label) => (String(label).length > 24 ? `${String(label).slice(0, 23)}…` : label),
        },
        // A percentage on a sliver collides with its neighbours and says nothing
        // the table does not — the same 4% floor `_slice_labels` applies in the PDF.
        dataLabels: { enabled: true, formatter: (val) => (val >= 4 ? `${Number(val).toFixed(1)}%` : ''), style: { fontFamily: CHART_FONT_FAMILY, fontWeight: 'bold' }, dropShadow: { enabled: false } },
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
  }, [donutRows, isDark, cardBg, labelColor, textColor, chart?.kind])

  // Top-N only; the table beside the chart is the complete, ordered list.
  // A bar keeps its negatives — see `toRows`.
  const signedRows = useMemo(() => toRows(section || {}, { positiveOnly: false }), [section])
  const barRows = useMemo(() => topRows(signedRows, RANKED_BAR_LIMIT), [signedRows])

  if (!chart) return null

  // ApexCharts updates an existing instance in place when its props change, and
  // that path mishandles a swapped chart type or a different slice count — it
  // reads stale label/axis config and throws. Keying on the chart's identity
  // remounts it instead, so switching reports (or a filter changing the row
  // count) always builds a fresh chart.
  const pointCount = (seriesConfig || lineConfig || paretoConfig)?.categories?.length
    ?? (chart.kind === 'donut' || chart.kind === 'pie' ? donutRows.length : barRows.length)
  const chartKey = isMultiSeries(chart)
    ? `${chart.kind}-${chart.label_column}-${toSeries(chart).map((entry) => entry.key).join('-')}-${pointCount}`
    : `${chart.kind}-${chart.label_column}-${chart.value_column}-${pointCount}`

  if (isMultiSeries(chart)) {
    if (!seriesConfig) return null
    return (
      <InventoryChartCard
        key={chartKey}
        title={chart.title || section.header}
        icon="solar:chart-2-broken"
        type="bar"
        options={seriesConfig.options}
        series={seriesConfig.series}
        height={height}
      />
    )
  }

  if (chart.kind === 'line') {
    if (!lineConfig) return null
    return (
      <InventoryChartCard
        key={chartKey}
        title={chart.title || section.header}
        icon="solar:graph-new-up-broken"
        type="line"
        options={lineConfig.options}
        series={lineConfig.series}
        height={height}
      />
    )
  }

  if (chart.kind === 'pareto') {
    if (!paretoConfig) return null
    return (
      <InventoryChartCard
        key={chartKey}
        title={chart.title || section.header}
        icon="solar:ranking-broken"
        // A mixed column+line chart is declared as `line` at the chart level;
        // each series carries its own `type`.
        type="line"
        options={paretoConfig.options}
        series={paretoConfig.series}
        height={height}
      />
    )
  }

  if (!rows.length) return null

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
      data={barRows}
      color={PALETTE[0]}
      allowNegative
      height={Math.max(height, barRows.length * BAR_BAND + BAR_CHROME)}
    />
  )
}

export default ReportSectionChart
