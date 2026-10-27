'use client'

import dynamic from 'next/dynamic'
import { Card, CardBody } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useChartTheme } from './dashboardHelpers'

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false })

/**
 * ChartCard — themed card shell around an ApexChart. Centralizes the card
 * border/background theming and the empty state so individual charts only
 * supply their `options`/`series`. Pass `hasData={false}` to render the empty
 * placeholder instead of the chart.
 *
 * Promoted from inventory (as `InventoryChartCard`) when HRM needed the same
 * shell; the inventory name is kept as a re-export shim.
 *
 * `bare` drops the card frame and renders only the contents. It exists so two
 * charts that answer one question can share a single card instead of sitting in
 * two, without either of them growing its own copy of the ApexCharts wiring.
 * A card inside a card is the visual noise this whole kit is trying to avoid.
 */
const ChartCard = ({
  title,
  icon,
  type = 'bar',
  options,
  series,
  height = 270,
  hasData = true,
  emptyText = 'No data available.',
  headerRight = null,
  // Content under the chart, inside the same card. Exists so a chart and the
  // numbers that belong to it stop being two cards saying the same thing.
  footer = null,
  bare = false,
  className = '',
  children,
}) => {
  const { cardBg, borderColor, textColor } = useChartTheme()

  const content = (
    <>
      {(title || headerRight) && (
        <div className="d-flex align-items-center justify-content-between mb-3">
          <h5 className="card-title fw-bold mb-0 d-flex align-items-center gap-2" style={{ fontFamily: 'Outfit, sans-serif', letterSpacing: '0.3px', color: textColor }}>
            {icon && <IconifyIcon icon={icon} className="text-primary fs-20" />}
            {title}
          </h5>
          {headerRight}
        </div>
      )}
      {hasData && options && series ? (
        <div style={{ minHeight: height }}>
          <ReactApexChart options={options} series={series} type={type} height={height} />
        </div>
      ) : children ? (
        children
      ) : (
        <div className="text-center py-5 text-muted">{emptyText}</div>
      )}
      {footer}
    </>
  )

  if (bare) return <div className={className}>{content}</div>

  return (
    <Card className={`border shadow-none rounded-4 h-100 ${className}`} style={{ background: cardBg, borderColor }}>
      <CardBody className="p-4">{content}</CardBody>
    </Card>
  )
}

export default ChartCard
