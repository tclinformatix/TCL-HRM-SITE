'use client'

import { useMemo } from 'react'
import ChartCard from './ChartCard'
import { useChartTheme, CHART_ANIMATION, CHART_FONT_FAMILY, fmtAmount, fmtCompact } from './dashboardHelpers'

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
 *
 * ## Mixed series
 *
 * A series may carry its own `type` ('area' | 'line' | 'column') and
 * `opposite: true` to sit on a right-hand axis with its own scale. That turns
 * this into a combo chart, which exists so that two questions sharing one
 * x-axis can share one card: daily hours as columns against a cumulative total
 * as a line says more in one frame than the same data split across two, and
 * costs half the vertical space. Without `opposite` a cumulative series
 * flattens the daily one against a scale ten times too tall.
 *
 * `secondaryTitle` labels that right axis, because an unlabelled second scale
 * is worse than no second scale.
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
  secondaryFormatter = null,
  secondaryTitle = '',
  emptyText = 'No activity in this period.',
  maxXLabels = 8,
  headerRight = null,
  footer = null,
  bare = false,
  className = '',
}) => {
  const { isDark, labelColor, gridColor } = useChartTheme()

  const config = useMemo(() => {
    if (!categories.length || !series.length) return null
    // A datum is either a bare number or `{ y, fillColor }` -- the second form
    // exists so one mark can be emphasised (the current month, the day being
    // looked at) without inventing a second series for it, which would claim
    // the two are different things rather than the same thing highlighted.
    //
    // `null` is preserved as a GAP rather than coerced to zero. Apex draws a
    // gap for null and a mark on the baseline for 0, and those are different
    // claims: "we did not measure this" against "this was none". The coercion
    // that used to happen here made every absent point read as a real zero,
    // which is the same misreading the series providers avoid by emitting a
    // row for every bucket including the empty ones. It also makes a forecast
    // tail possible at all -- a dashed series that is null across the
    // historical region and only takes values past the last actual point.
    const valueOf = (datum) => {
      const raw = datum && typeof datum === 'object' ? datum.y : datum
      if (raw === null || raw === undefined || raw === '') return null
      const value = Number(raw)
      return Number.isFinite(value) ? value : null
    }

    const hasAny = series.some(
      (entry) => (entry.data || []).some((datum) => (valueOf(datum) || 0) > 0),
    )
    if (!hasAny) return null


    const isMixed = series.some((entry) => entry.type)
    const hasSecondary = series.some((entry) => entry.opposite)
    const rightFormatter = secondaryFormatter || axisFormatter
    // Whether the marks are columns, which decides how they are filled and
    // stroked. Read from the chart's own `type` as well as the per-series one,
    // because a single-series bar chart sets only the former -- and that is
    // exactly the case the fill below used to get wrong.
    const isColumnar = !isMixed && (type === 'bar' || type === 'column')

    return {
      series: series.map((entry) => ({
        name: entry.name,
        // Apex reads the per-series type only in mixed mode; naming it on every
        // series keeps the chart's own `type` from silently overriding one.
        ...(isMixed ? { type: entry.type || 'line' } : {}),
        data: (entry.data || []).map((datum) => (
          datum && typeof datum === 'object'
            ? { ...datum, y: valueOf(datum) }
            : valueOf(datum)
        )),
      })),
      options: {
        chart: {
          type: isMixed ? 'line' : type,
          fontFamily: CHART_FONT_FAMILY,
          toolbar: { show: false },
          background: 'transparent',
          stacked: false,
          animations: CHART_ANIMATION,
        },
        theme: { mode: isDark ? 'dark' : 'light' },
        colors: series.map((entry) => entry.color || '#6366f1'),
        dataLabels: { enabled: false },
        stroke: isMixed
          // A column with a 2.5px stroke reads as a bar with a border; only the
          // line and area series should be drawn with one.
          ? {
              curve: 'smooth',
              width: series.map((entry) => (entry.type === 'column' ? 0 : 2.5)),
              dashArray: series.map((entry) => (entry.dashed ? 5 : 0)),
            }
          // Same reasoning for a chart that is *entirely* columns. It used to
          // fall through to the line branch and draw a 2.5px outline round
          // every bar.
          : { curve: 'smooth', width: isColumnar ? 0 : 2.5 },
        fill: isMixed
          ? {
              type: series.map((entry) => (entry.type === 'column' ? 'solid' : 'gradient')),
              opacity: series.map((entry) => (entry.type === 'column' ? 0.85 : 1)),
              gradient: { shadeIntensity: 1, opacityFrom: 0.3, opacityTo: 0.05, stops: [0, 90, 100] },
            }
          : isColumnar
            // The bug that made every single-series bar chart look grey. An
            // AREA gradient fades 0.35 -> 0.05 down the mark, which is right
            // for a band under a line and washes a column out to nearly the
            // card's own background -- so a deliberately-chosen series colour
            // arrived on screen as a pale smear. A column is a solid mark: it
            // keeps its hue top to bottom, shaded just enough to give the bar
            // some body.
            ? {
                type: 'gradient',
                gradient: {
                  shade: 'dark',
                  type: 'vertical',
                  shadeIntensity: 0.15,
                  opacityFrom: 1,
                  opacityTo: 0.82,
                  stops: [0, 100],
                },
              }
            : {
                type: 'gradient',
                gradient: { shadeIntensity: 1, opacityFrom: 0.35, opacityTo: 0.05, stops: [0, 90, 100] },
              },
        plotOptions: {
          bar: {
            columnWidth: '55%',
            // Rounded at the data end only, anchored to the baseline. A radius
            // applied to the whole box rounds the foot of the bar off the axis
            // and makes short bars look like floating pills.
            borderRadius: 4,
            borderRadiusApplication: 'end',
            borderRadiusWhenStacked: 'all',
          },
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
        yaxis: hasSecondary
          ? series.map((entry) => ({
              seriesName: entry.name,
              opposite: Boolean(entry.opposite),
              // Only one axis per side draws its ticks; the rest share it, or
              // Apex stacks four scales down the edge of the card.
              show: entry.name === series.find((s) => Boolean(s.opposite) === Boolean(entry.opposite))?.name,
              // Always an object, never `undefined`. ApexCharts maps over the
              // yaxis array and reads `title.text` unconditionally, so a single
              // missing title throws and takes the whole chart down.
              title: {
                text: entry.opposite ? secondaryTitle : '',
                style: { color: labelColor, fontSize: '10px', fontWeight: 500 },
              },
              labels: {
                style: { colors: labelColor, fontFamily: CHART_FONT_FAMILY },
                formatter: (val) => (entry.opposite ? rightFormatter(val) : axisFormatter(val)),
              },
            }))
          : {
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
  }, [categories, series, type, isDark, labelColor, gridColor, valueFormatter,
      axisFormatter, secondaryFormatter, secondaryTitle, maxXLabels])

  return (
    <ChartCard
      title={title}
      icon={icon}
      headerRight={headerRight}
      type={series.some((entry) => entry.type) ? 'line' : type}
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

export default TrendChart
