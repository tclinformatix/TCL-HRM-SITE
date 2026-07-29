'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Modal, Row, Spinner, Table } from 'react-bootstrap'
import dynamic from 'next/dynamic'

import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatAmount } from '@/utils/numberFormatter'
import { showToast } from '@/utils/toast'
import { purchaseOrderApi } from '../utils/purchaseOrderApi'
import { PoStat, PoStatStrip } from './PoStat'
import { useThemeMode, chartTheme, CHART_COLORS } from './poChartTheme'

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false })

/**
 * Price intelligence for a single item: what every supplier last charged for it,
 * and how the price has moved over time.
 *
 * Only committed purchases count (APPROVED and beyond) — a draft PO is not evidence
 * of a price anyone agreed to. Prices are compared in base currency, since a PO's
 * unit_price is stored in its own purchase currency.
 */
const ItemPriceHistoryModal = ({ show, onHide, item, currentPoId, currentUnitPrice }) => {
  const isDark = useThemeMode()
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState(null)

  const itemId = item?.item
  const itemName = item?.item_name || item?.item_sku || 'Item'

  const fetchHistory = useCallback(async () => {
    if (!itemId) return
    setLoading(true)
    try {
      const res = await purchaseOrderApi.getItemPriceHistory({
        itemId,
        excludePoId: currentPoId,
        limit: 20,
      })
      setData(res)
    } catch (err) {
      showToast(err.message || 'Failed to load price history.', 'danger')
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [itemId, currentPoId])

  useEffect(() => {
    if (show) fetchHistory()
  }, [show, fetchHistory])

  const suppliers = data?.by_supplier || []
  const points = data?.points || []
  const summary = data?.summary
  const hasHistory = points.length > 0

  const currentPrice = Number(currentUnitPrice) || 0
  const bestPrice = Number(summary?.best_price_base) || 0
  const deltaVsBest = hasHistory && bestPrice > 0 && currentPrice > 0 ? currentPrice - bestPrice : null
  const deltaPct = deltaVsBest !== null && bestPrice > 0 ? (deltaVsBest / bestPrice) * 100 : null

  const theme = chartTheme(isDark)
  // Both charts share a height so the pair reads as one block.
  const chartHeight = Math.min(320, Math.max(200, suppliers.length * 42 + 80))

  const supplierChart = useMemo(() => ({
    series: [{ name: 'Last price', data: suppliers.map((s) => s.last_price_base) }],
    options: {
      ...theme.base,
      chart: { ...theme.base.chart, type: 'bar' },
      plotOptions: { bar: { horizontal: true, barHeight: '42%', borderRadius: 3, distributed: true } },
      // Only the best price is coloured; everything else stays neutral so the
      // cheapest supplier is the one thing that reads at a glance.
      colors: suppliers.map((s) =>
        s.last_price_base === bestPrice ? CHART_COLORS.success : CHART_COLORS.muted
      ),
      legend: { show: false },
      dataLabels: { enabled: false },
      grid: theme.grid,
      xaxis: {
        ...theme.axis,
        categories: suppliers.map((s) => s.supplier_name),
        labels: { ...theme.axis.labels, formatter: (val) => formatAmount(val) },
      },
      // `axisBorder` is spelled out because ApexCharts reads
      // `yaxis[0].axisBorder.width.toString()` unconditionally for horizontal
      // bars. It normally comes from the defaults, but an in-place
      // updateOptions() replaces this object wholesale — leaving `width`
      // undefined and throwing "Cannot read properties of undefined".
      yaxis: {
        axisBorder: { show: false, color: '#e0e0e0', width: 1, offsetX: 0, offsetY: 0 },
        labels: { style: { colors: theme.labelColor, fontFamily: theme.fontFamily, fontSize: '12px' } },
      },
      tooltip: {
        theme: isDark ? 'dark' : 'light',
        y: { formatter: (val) => formatAmount(val) },
      },
    },
  }), [suppliers, bestPrice, theme, isDark])

  const trendChart = useMemo(() => ({
    series: [{ name: 'Unit price', data: points.map((p) => p.unit_price_base) }],
    options: {
      ...theme.base,
      chart: { ...theme.base.chart, type: 'line' },
      colors: [CHART_COLORS.primary],
      stroke: { width: 2, curve: 'smooth' },
      markers: { size: 3, strokeWidth: 2, strokeColors: '#fff', hover: { size: 5 } },
      dataLabels: { enabled: false },
      grid: theme.grid,
      xaxis: {
        ...theme.axis,
        categories: points.map((p) =>
          p.purchased_at ? new Date(p.purchased_at).toLocaleDateString('en-GB') : p.po_no
        ),
      },
      yaxis: {
        labels: {
          style: { colors: theme.labelColor, fontFamily: theme.fontFamily, fontSize: '11px' },
          formatter: (val) => formatAmount(val),
        },
      },
      tooltip: {
        theme: isDark ? 'dark' : 'light',
        custom: ({ dataPointIndex }) => {
          const p = points[dataPointIndex]
          if (!p) return ''
          return `<div class="p-2 fs-13">
              <div class="fw-semibold">${p.supplier_name}</div>
              <div class="text-muted">${p.po_no}</div>
              <div class="fw-bold mt-1">${formatAmount(p.unit_price_base)}</div>
            </div>`
        },
      },
    },
  }), [points, theme, isDark])

  return (
    <Modal show={show} onHide={onHide} size="xl" centered scrollable>
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:graph-up-broken" className="text-primary" />
          Price Intelligence — {itemName}
        </Modal.Title>
      </Modal.Header>

      <Modal.Body>
        {loading ? (
          <div className="text-center py-5">
            <Spinner size="sm" className="me-2" />
            <span className="text-muted fs-13">Loading price history…</span>
          </div>
        ) : !hasHistory ? (
          <div className="text-center py-5">
            <IconifyIcon icon="solar:box-broken" className="text-muted" style={{ fontSize: '2.5rem' }} />
            <h6 className="mt-3 mb-1">First purchase of this item</h6>
            <p className="text-muted fs-13 mb-0">
              There are no earlier committed purchases of <strong>{itemName}</strong> to compare against.
              Once this purchase order is approved, it will become the baseline for future orders.
            </p>
          </div>
        ) : (
          <>
            <PoStatStrip className="mb-4">
              <PoStat
                label="Best price"
                value={formatAmount(summary.best_price_base)}
                sub="Lowest committed price"
                tone="success"
              />
              <PoStat
                label="Average price"
                value={formatAmount(summary.avg_price_base)}
                sub={`Across ${summary.purchase_count} purchase${summary.purchase_count === 1 ? '' : 's'}`}
              />
              <PoStat
                label="Highest price"
                value={formatAmount(summary.worst_price_base)}
                sub={`${summary.supplier_count} supplier${summary.supplier_count === 1 ? '' : 's'}`}
              />
              <PoStat
                label="This order"
                value={currentPrice > 0 ? formatAmount(currentPrice) : '—'}
                sub={
                  deltaVsBest === null
                    ? 'Not comparable'
                    : deltaVsBest > 0
                      ? `${formatAmount(deltaVsBest)} (${deltaPct.toFixed(1)}%) above best`
                      : deltaVsBest < 0
                        ? `${formatAmount(Math.abs(deltaVsBest))} below previous best`
                        : 'Matches best price'
                }
                tone={
                  deltaVsBest === null || deltaVsBest === 0
                    ? undefined
                    : deltaVsBest > 0
                      ? 'warning'
                      : 'success'
                }
              />
            </PoStatStrip>

            <Row className="g-4">
              <Col lg={6}>
                <h6 className="text-muted text-uppercase mb-2" style={{ fontSize: '0.66rem', letterSpacing: '0.06em' }}>
                  Last price by supplier
                </h6>
                <ReactApexChart
                  options={supplierChart.options}
                  series={supplierChart.series}
                  type="bar"
                  height={chartHeight}
                />
              </Col>
              <Col lg={6}>
                <h6 className="text-muted text-uppercase mb-2" style={{ fontSize: '0.66rem', letterSpacing: '0.06em' }}>
                  Price trend
                </h6>
                <ReactApexChart
                  options={trendChart.options}
                  series={trendChart.series}
                  type="line"
                  height={chartHeight}
                />
              </Col>
            </Row>

            <h6 className="fs-13 fw-semibold mt-4 mb-2">Purchase history</h6>
            <div className="table-responsive">
              <Table size="sm" hover className="mb-0 fs-13 align-middle">
                <thead className="bg-light-subtle">
                  <tr className="text-muted">
                    <th>Date</th>
                    <th>PO</th>
                    <th>Supplier</th>
                    <th className="text-end">Quantity</th>
                    <th className="text-end">Unit price</th>
                    <th className="text-end">Base price</th>
                  </tr>
                </thead>
                <tbody>
                  {[...points].reverse().map((p, i) => (
                    <tr key={`${p.po_id}-${i}`}>
                      <td className="font-monospace">
                        {p.purchased_at ? new Date(p.purchased_at).toLocaleDateString('en-GB') : '—'}
                      </td>
                      <td className="font-monospace">{p.po_no}</td>
                      <td>{p.supplier_name}</td>
                      <td className="text-end font-monospace">
                        {formatAmount(p.quantity)} {p.uom}
                      </td>
                      <td className="text-end font-monospace">
                        {p.currency_code} {formatAmount(p.unit_price)}
                      </td>
                      <td
                        className={`text-end font-monospace fw-semibold ${
                          p.unit_price_base === bestPrice ? 'text-success' : ''
                        }`}
                      >
                        {formatAmount(p.unit_price_base)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
            <small className="text-muted d-block mt-2 fs-12">
              Prices are normalised to base currency using each order&apos;s exchange rate, so they are
              comparable across currencies. Only committed purchases (approved and beyond) are included.
            </small>
          </>
        )}
      </Modal.Body>

      <Modal.Footer className="py-2">
        <AppButton variant="light" size="sm" onClick={onHide}>
          Close
        </AppButton>
      </Modal.Footer>
    </Modal>
  )
}

export default ItemPriceHistoryModal
