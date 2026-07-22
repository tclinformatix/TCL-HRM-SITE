'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Card, CardBody, Spinner, Table } from 'react-bootstrap'
import dynamic from 'next/dynamic'

import AppButton from '@/components/ui/AppButton'
import CardTabs from '@/components/ui/CardTabs'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatAmount } from '@/utils/numberFormatter'
import { showToast } from '@/utils/toast'
import { purchaseOrderApi } from '../utils/purchaseOrderApi'
import ItemPriceHistoryModal from './ItemPriceHistoryModal'
import { PoStat, PoStatStrip } from './PoStat'
import { CHART_COLORS, chartTheme, useThemeMode } from './poChartTheme'

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false })

const EmptyState = ({ icon, title, message }) => (
  <div className="text-center py-5">
    <IconifyIcon icon={icon} className="text-muted" style={{ fontSize: '2.5rem' }} />
    <h6 className="mt-3 mb-1">{title}</h6>
    <p className="text-muted fs-13 mb-0 mx-auto" style={{ maxWidth: '520px' }}>
      {message}
    </p>
  </div>
)

/**
 * Decision support for the buyer: how this PO's rates compare to the BOQ budget,
 * and how its prices compare to what has actually been paid for these items before.
 */
const PurchaseOrderInsightsSection = ({ record, items = [] }) => {
  const isDark = useThemeMode()
  const [activeTab, setActiveTab] = useState('budget')
  const [budget, setBudget] = useState(null)
  const [loading, setLoading] = useState(true)
  const [priceItem, setPriceItem] = useState(null)

  const poId = record?.id

  const fetchBudget = useCallback(async () => {
    if (!poId) return
    setLoading(true)
    try {
      setBudget(await purchaseOrderApi.getBudgetComparison(poId))
    } catch (err) {
      showToast(err.message || 'Failed to load budget comparison.', 'danger')
      setBudget(null)
    } finally {
      setLoading(false)
    }
  }, [poId])

  useEffect(() => {
    fetchBudget()
  }, [fetchBudget])

  const budgetedLines = useMemo(
    () => (budget?.lines || []).filter((l) => l.has_budget),
    [budget]
  )

  const theme = chartTheme(isDark)

  const varianceChart = useMemo(() => ({
    series: [
      { name: 'Planned rate', data: budgetedLines.map((l) => l.planned_rate) },
      { name: 'Purchase rate', data: budgetedLines.map((l) => l.unit_price_base) },
    ],
    options: {
      ...theme.base,
      chart: { ...theme.base.chart, type: 'bar' },
      colors: [CHART_COLORS.muted, CHART_COLORS.primary],
      plotOptions: { bar: { columnWidth: '45%', borderRadius: 3 } },
      dataLabels: { enabled: false },
      grid: theme.grid,
      legend: {
        position: 'top',
        horizontalAlign: 'left',
        offsetX: -8,
        fontFamily: theme.fontFamily,
        fontSize: '11px',
        labels: { colors: theme.labelColor },
        markers: { width: 8, height: 8, radius: 8 },
        itemMargin: { horizontal: 10 },
      },
      xaxis: {
        ...theme.axis,
        categories: budgetedLines.map((l) => l.item_name),
      },
      yaxis: {
        labels: {
          style: { colors: theme.labelColor, fontFamily: theme.fontFamily, fontSize: '11px' },
          formatter: (val) => formatAmount(val),
        },
      },
      tooltip: {
        theme: isDark ? 'dark' : 'light',
        shared: true,
        intersect: false,
        y: { formatter: (val) => formatAmount(val) },
      },
    },
  }), [budgetedLines, theme, isDark])

  const summary = budget?.summary
  const currency = budget?.currency_code || record?.purchase_currency_code || ''
  const overBudget = (summary?.variance || 0) > 0

  const renderBudgetTab = () => {
    if (loading) {
      return (
        <div className="text-center py-5">
          <Spinner size="sm" className="me-2" />
          <span className="text-muted fs-13">Loading budget comparison…</span>
        </div>
      )
    }

    if (!budget?.has_any_budget) {
      return (
        <EmptyState
          icon="solar:chart-square-broken"
          title="No budget baseline for this purchase order"
          message="None of these lines trace back to an approved BOQ budget line. Direct purchase orders and general (non-BOQ) requisition items have no planned rate to compare against, so there is no variance to report."
        />
      )
    }

    return (
      <>
        <PoStatStrip className="mb-3">
          <PoStat
            label="Planned value"
            value={`${currency} ${formatAmount(summary.planned_value)}`}
            sub={`${summary.budgeted_line_count} budgeted line${summary.budgeted_line_count === 1 ? '' : 's'}`}
          />
          <PoStat
            label="Actual value"
            value={`${currency} ${formatAmount(summary.actual_value)}`}
            sub="At this order's rates"
          />
          <PoStat
            label="Variance"
            value={`${overBudget ? '+' : ''}${formatAmount(summary.variance)}`}
            sub={
              summary.variance_pct === null
                ? 'No baseline value'
                : `${summary.variance_pct > 0 ? '+' : ''}${summary.variance_pct.toFixed(2)}% vs budget`
            }
            tone={overBudget ? 'danger' : 'success'}
          />
          <PoStat
            label="Over budget"
            value={`${summary.over_budget_line_count} / ${summary.budgeted_line_count}`}
            sub={
              summary.unbudgeted_line_count > 0
                ? `${summary.unbudgeted_line_count} line${summary.unbudgeted_line_count === 1 ? '' : 's'} without a budget`
                : 'All lines have a baseline'
            }
            tone={summary.over_budget_line_count > 0 ? 'warning' : undefined}
          />
        </PoStatStrip>

        <div className="mb-3">
          <ReactApexChart
            options={varianceChart.options}
            series={varianceChart.series}
            type="bar"
            height={240}
          />
        </div>

        <div className="table-responsive">
          <Table size="sm" hover className="mb-0 fs-13 align-middle">
            <thead className="bg-light-subtle">
              <tr className="text-muted">
                <th>Item</th>
                <th className="text-end">Planned rate</th>
                <th className="text-end">Purchase rate</th>
                <th className="text-end">Variance</th>
                <th className="text-end">Variance %</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {(budget.lines || []).map((line) => (
                <tr key={line.line_id}>
                  <td className="fw-medium">
                    {line.item_name}
                    {line.order_uom && <small className="text-muted ms-1">({line.order_uom})</small>}
                  </td>
                  {line.has_budget ? (
                    <>
                      <td className="text-end font-monospace">{formatAmount(line.planned_rate)}</td>
                      <td className="text-end font-monospace">{formatAmount(line.unit_price_base)}</td>
                      <td
                        className={`text-end font-monospace fw-semibold ${
                          line.variance > 0 ? 'text-danger' : 'text-success'
                        }`}
                      >
                        {line.variance > 0 ? '+' : ''}
                        {formatAmount(line.variance)}
                      </td>
                      <td
                        className={`text-end font-monospace fw-semibold ${
                          line.variance > 0 ? 'text-danger' : 'text-success'
                        }`}
                      >
                        {line.variance_pct === null
                          ? '—'
                          : `${line.variance_pct > 0 ? '+' : ''}${line.variance_pct.toFixed(2)}%`}
                      </td>
                      <td>
                        {line.uom_mismatch && (
                          <Badge bg="warning" className="fw-normal" title={`Budget is in ${line.budget_uom}, this order is in ${line.order_uom}`}>
                            Unit mismatch ({line.budget_uom} vs {line.order_uom})
                          </Badge>
                        )}
                      </td>
                    </>
                  ) : (
                    <td colSpan={5} className="text-muted fst-italic">
                      No budget baseline for this item
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </Table>
        </div>

        {(budget.lines || []).some((l) => l.uom_mismatch) && (
          <small className="text-muted d-block mt-2 fs-12">
            A unit mismatch means the budget was planned in a different unit of measure than this order
            was raised in, so those two rates are not directly comparable. Treat that variance as
            indicative only.
          </small>
        )}
      </>
    )
  }

  const renderPriceTab = () => {
    if (!items.length) {
      return (
        <EmptyState
          icon="solar:box-broken"
          title="No line items"
          message="Add line items to this purchase order to compare their prices against previous purchases."
        />
      )
    }

    return (
      <>
        <p className="text-muted fs-13">
          Compare each item&apos;s rate on this order against what suppliers have actually charged for it
          before. Only committed purchases (approved and beyond) are counted.
        </p>
        <div className="table-responsive">
          <Table size="sm" hover className="mb-0 fs-13 align-middle">
            <thead className="bg-light-subtle">
              <tr className="text-muted">
                <th>Item</th>
                <th className="text-end">Quantity</th>
                <th className="text-end">Unit price</th>
                <th className="text-end">Line total</th>
                <th className="text-end">Price history</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="fw-medium">
                    {item.item_name || item.item_sku || '—'}
                    {item.unit_symbol && <small className="text-muted ms-1">({item.unit_symbol})</small>}
                  </td>
                  <td className="text-end font-monospace">{formatAmount(item.ordered_quantity)}</td>
                  <td className="text-end font-monospace">{formatAmount(item.unit_price)}</td>
                  <td className="text-end font-monospace">{formatAmount(item.line_total)}</td>
                  <td className="text-end">
                    <AppButton
                      variant="soft-primary"
                      size="sm"
                      icon="solar:graph-up-broken"
                      onClick={() => setPriceItem(item)}
                    >
                      <span>Compare</span>
                    </AppButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      </>
    )
  }

  return (
    <>
      <section className='border-top border-primary-subtle pt-3 mt-2'>
        <h6 className="mb-3 d-flex align-items-center gap-2 fs-14">
          <IconifyIcon icon="solar:chart-2-broken" className="text-primary fs-18" />
          Insights
        </h6>
        <CardTabs
          activeKey={activeTab}
          onSelect={setActiveTab}
          tabs={[
            {
              eventKey: 'budget',
              label: 'Budget Variance',
              icon: 'solar:chart-square-broken',
              badge: summary?.over_budget_line_count || undefined,
            },
            {
              eventKey: 'price',
              label: 'Price Intelligence',
              icon: 'solar:graph-up-broken',
            },
          ]}
        />
        <CardBody className="p-3">
          {activeTab === 'budget' ? renderBudgetTab() : renderPriceTab()}
        </CardBody>
      </section>

      <ItemPriceHistoryModal
        show={Boolean(priceItem)}
        onHide={() => setPriceItem(null)}
        item={priceItem}
        currentPoId={poId}
        currentUnitPrice={priceItem?.unit_price}
      />
    </>
  )
}

export default PurchaseOrderInsightsSection
