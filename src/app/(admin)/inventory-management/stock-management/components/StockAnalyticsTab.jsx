'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import dynamic from 'next/dynamic'
import { Row, Col, Card, CardBody, Badge, Table, Form, Alert, Nav, Tab } from 'react-bootstrap'
import Button from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatNumber } from '@/utils/numberFormatter'
import { stockManagementApi } from '../utils/stock-managementApi'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import FilterContainer from '@/components/FilterContainer'
import useOpt from '@/hooks/useOpt'

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false })

const CHART_FONT_FAMILY = 'Inter, sans-serif'

const useThemeMode = () => {
  const [theme, setTheme] = useState('light')

  useEffect(() => {
    if (typeof window === 'undefined') return

    const getTheme = () => document.documentElement.getAttribute('data-bs-theme') || 'light'
    setTheme(getTheme())

    const observer = new MutationObserver(() => {
      setTheme(getTheme())
    })

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-bs-theme'],
    })

    return () => observer.disconnect()
  }, [])

  return theme
}

const StockAnalyticsTab = ({ companyId, companyOptions = [], onCompanyChange, showAlert, onInvestigate }) => {
  const company = companyId
  const themeMode = useThemeMode()
  const isDark = themeMode === 'dark'

  // Colors based on theme
  const cardBg = isDark ? '#1a1f2c' : '#ffffff'
  const textColor = isDark ? '#f8fafc' : '#1e293b'
  const labelColor = isDark ? '#94a3b8' : '#64748b'
  const gridColor = isDark ? '#334155' : '#f1f5f9'
  const borderColor = isDark ? '#2d3748' : '#e2e8f0'

  // Tab State (valuation, aging, abc, gl-recon)
  const [subTab, setSubTab] = useState('valuation')

  // Filter States
  const [warehouse, setWarehouse] = useState('')
  const [stockStatus, setStockStatus] = useState('')
  const [hasStock, setHasStock] = useState('true')
  const [dateFrom, setDateFrom] = useState(() => {
    const d = new Date()
    d.setMonth(d.getMonth() - 1)
    return d.toISOString().split('T')[0]
  })
  const [dateTo, setDateTo] = useState(() => new Date().toISOString().split('T')[0])

  // Data States
  const [valuationData, setValuationData] = useState(null)
  const [agingData, setAgingData] = useState(null)
  const [abcData, setAbcData] = useState(null)
  const [glReconData, setGlReconData] = useState(null)

  // Loading States
  const [loading, setLoading] = useState(false)

  // Options
  const [warehouses, setWarehouses] = useState([])
  const [statuses, setStatuses] = useState({})

  const formatAmount = useCallback((value) => {
    return formatNumber(Number(value || 0), { minimumFractionDigits: 3, maximumFractionDigits: 3 })
  }, [])

  const loadOptions = useCallback(async (companyId) => {
    if (!companyId) return
    try {
      const utils = await stockManagementApi.getAnalyticsUtils(companyId)
      setWarehouses(Array.isArray(utils?.warehouses) ? utils.warehouses : [])
      setStatuses(utils?.stock_statuses || {})
    } catch (err) {
      showAlert(err.message || 'Failed to load options.', 'danger')
    }
  }, [showAlert])

  useEffect(() => {
    if (company) {
      loadOptions(company)
    }
  }, [company, loadOptions])

  const warehouseOptions = useOpt(warehouses, 'id', (w) => w.code ? `${w.code} - ${w.name}` : w.name)
  const statusOptions = useMemo(() => {
    return Object.entries(statuses || {}).map(([key, value]) => ({
      value: key,
      label: value,
    }))
  }, [statuses])

  const fetchValuation = useCallback(async () => {
    if (!company) return
    setLoading(true)
    try {
      const res = await stockManagementApi.fetchValuation(company, {
        warehouse,
        stock_status: stockStatus,
        has_stock: hasStock,
      })
      setValuationData(res)
    } catch (err) {
      showAlert(err.message || 'Failed to fetch valuation analytics.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [company, warehouse, stockStatus, hasStock, showAlert])

  const fetchAging = useCallback(async () => {
    if (!company) return
    setLoading(true)
    try {
      const res = await stockManagementApi.fetchAging(company, { warehouse })
      setAgingData(res)
    } catch (err) {
      showAlert(err.message || 'Failed to fetch aging analytics.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [company, warehouse, showAlert])

  const fetchABC = useCallback(async () => {
    if (!company) return
    setLoading(true)
    try {
      const res = await stockManagementApi.fetchABC(company, {
        warehouse,
        date_from: dateFrom,
        date_to: dateTo,
      })
      setAbcData(res)
    } catch (err) {
      showAlert(err.message || 'Failed to fetch ABC classification.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [company, warehouse, dateFrom, dateTo, showAlert])

  const fetchGLRecon = useCallback(async () => {
    if (!company) return
    setLoading(true)
    try {
      const res = await stockManagementApi.fetchGLRecon(company)
      setGlReconData(res)
    } catch (err) {
      showAlert(err.message || 'Failed to fetch GL reconciliation.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [company, showAlert])

  useEffect(() => {
    if (subTab === 'valuation') fetchValuation()
    if (subTab === 'aging') fetchAging()
    if (subTab === 'abc') fetchABC()
    if (subTab === 'gl-recon') fetchGLRecon()
  }, [subTab, company, warehouse, stockStatus, hasStock, dateFrom, dateTo, fetchValuation, fetchAging, fetchABC, fetchGLRecon])

  useEffect(() => {
    if (company) {
      stockManagementApi.fetchGLRecon(company).then(setGlReconData).catch(() => {})
    }
  }, [company])

  const handleResetFilters = () => {
    setWarehouse('')
    setStockStatus('')
    setHasStock('true')
    const d = new Date()
    d.setMonth(d.getMonth() - 1)
    setDateFrom(d.toISOString().split('T')[0])
    setDateTo(new Date().toISOString().split('T')[0])
  }

  const activeFilterCount = useMemo(() => {
    let count = 0
    if (warehouse) count++
    if (subTab === 'valuation') {
      if (stockStatus) count++
      if (hasStock === 'true') count++
    }
    if (subTab === 'abc') {
      if (dateFrom) count++
      if (dateTo) count++
    }
    return count
  }, [warehouse, stockStatus, hasStock, dateFrom, dateTo, subTab])

  // Valuation Status Donut Options
  const valuationStatusDonutConfig = useMemo(() => {
    if (!valuationData || !valuationData.by_status) return null
    const series = valuationData.by_status.map(s => Number(s.value))
    const labels = valuationData.by_status.map(s => s.stock_status)

    const colorsMap = {
      AVAILABLE: '#10b981', // green
      QUARANTINE: '#f59e0b', // warning
      REJECTED: '#ef4444', // danger
    }
    const colors = labels.map(label => colorsMap[label] || '#6366f1')

    return {
      series,
      options: {
        chart: {
          type: 'donut',
          fontFamily: CHART_FONT_FAMILY,
          background: 'transparent',
        },
        labels,
        colors,
        theme: {
          mode: isDark ? 'dark' : 'light',
        },
        stroke: {
          show: true,
          width: 2,
          colors: [cardBg],
        },
        legend: {
          position: 'bottom',
          labels: {
            colors: labelColor,
          },
        },
        tooltip: {
          y: {
            formatter: (val) => `${formatAmount(val)}`,
          },
        },
        plotOptions: {
          pie: {
            donut: {
              size: '70%',
              labels: {
                show: true,
                total: {
                  show: true,
                  label: 'Total Value',
                  color: labelColor,
                  formatter: () => formatAmount(valuationData.total_value),
                },
              },
            },
          },
        },
      },
    }
  }, [valuationData, isDark, cardBg, labelColor, formatAmount])

  // Valuation Category Bar Options
  const valuationCategoryBarConfig = useMemo(() => {
    if (!valuationData || !valuationData.by_category) return null
    const categories = valuationData.by_category.map(c => c.category || 'Uncategorized')
    const values = valuationData.by_category.map(c => Number(c.value))

    return {
      series: [{ name: 'Value', data: values }],
      options: {
        chart: {
          type: 'bar',
          fontFamily: CHART_FONT_FAMILY,
          toolbar: { show: false },
          background: 'transparent',
        },
        plotOptions: {
          bar: {
            horizontal: true,
            barHeight: '45%',
            borderRadius: 4,
          },
        },
        theme: {
          mode: isDark ? 'dark' : 'light',
        },
        colors: ['#6366f1'],
        xaxis: {
          categories,
          labels: {
            style: { colors: labelColor },
            formatter: (val) => formatAmount(val),
          },
        },
        yaxis: {
          labels: {
            style: { colors: labelColor },
          },
        },
        grid: {
          borderColor: gridColor,
          strokeDashArray: 4,
        },
        tooltip: {
          y: {
            formatter: (val) => formatAmount(val),
          },
        },
      },
    }
  }, [valuationData, isDark, labelColor, gridColor, formatAmount])

  // Aging Chart Options
  const agingColumnConfig = useMemo(() => {
    if (!agingData || !agingData.buckets) return null
    const buckets = agingData.buckets
    const seriesData = [
      Number(buckets['0-30'] || 0),
      Number(buckets['31-60'] || 0),
      Number(buckets['61-90'] || 0),
      Number(buckets['90+'] || 0),
    ]

    return {
      series: [{ name: 'Aging Value', data: seriesData }],
      options: {
        chart: {
          type: 'bar',
          fontFamily: CHART_FONT_FAMILY,
          toolbar: { show: false },
          background: 'transparent',
        },
        plotOptions: {
          bar: {
            columnWidth: '40%',
            borderRadius: 4,
            distributed: true,
          },
        },
        theme: {
          mode: isDark ? 'dark' : 'light',
        },
        colors: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444'], // Blue, Green, Orange, Red
        xaxis: {
          categories: ['0-30 Days', '31-60 Days', '61-90 Days', '90+ Days'],
          labels: {
            style: { colors: labelColor },
          },
        },
        yaxis: {
          labels: {
            style: { colors: labelColor },
            formatter: (val) => formatAmount(val),
          },
        },
        grid: {
          borderColor: gridColor,
          strokeDashArray: 4,
        },
        legend: {
          show: false,
        },
        tooltip: {
          y: {
            formatter: (val) => formatAmount(val),
          },
        },
      },
    }
  }, [agingData, isDark, labelColor, gridColor, formatAmount])

  // ABC Analysis Pareto Chart Options
  const abcParetoConfig = useMemo(() => {
    if (!abcData || !abcData.items || abcData.items.length === 0) return null
    
    // Top 10 items for a clean chart
    const topItems = abcData.items.slice(0, 10)
    const categories = topItems.map(item => item.item_sku || item.item_name)
    const values = topItems.map(item => Number(item.consumption_value))
    const lineData = topItems.map(item => Number(item.cumulative_pct))

    return {
      series: [
        {
          name: 'Consumption Value',
          type: 'column',
          data: values,
        },
        {
          name: 'Cumulative %',
          type: 'line',
          data: lineData,
        },
      ],
      options: {
        chart: {
          height: 300,
          type: 'line',
          fontFamily: CHART_FONT_FAMILY,
          toolbar: { show: false },
          background: 'transparent',
        },
        stroke: {
          width: [0, 3],
          curve: 'smooth',
        },
        theme: {
          mode: isDark ? 'dark' : 'light',
        },
        colors: ['#6366f1', '#f43f5e'],
        plotOptions: {
          bar: {
            columnWidth: '35%',
            borderRadius: 4,
          },
        },
        xaxis: {
          categories,
          labels: {
            style: { colors: labelColor },
          },
        },
        yaxis: [
          {
            title: {
              text: 'Value',
              style: { color: labelColor },
            },
            labels: {
              style: { colors: labelColor },
              formatter: (val) => formatAmount(val),
            },
          },
          {
            opposite: true,
            title: {
              text: 'Cumulative %',
              style: { color: labelColor },
            },
            min: 0,
            max: 100,
            labels: {
              style: { colors: labelColor },
              formatter: (val) => `${val}%`,
            },
          },
        ],
        grid: {
          borderColor: gridColor,
          strokeDashArray: 4,
        },
        tooltip: {
          shared: true,
          intersect: false,
          y: {
            formatter: (val, opts) => {
              if (opts.seriesIndex === 0) {
                return formatAmount(val)
              }
              return `${val}%`
            },
          },
        },
      },
    }
  }, [abcData, isDark, labelColor, gridColor, formatAmount])

  return (
    <div className="p-3">
      {/* GL Recon Alert Banner */}
      {glReconData && !glReconData.reconciled && (
        <Alert variant="danger" className="d-flex align-items-center justify-content-between p-3 mb-3 border-0 shadow-sm rounded-3">
          <div className="d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:danger-broken" className="fs-22 text-danger" />
            <div>
              <strong className="fs-14 text-dark">GL Reconciliation Mismatch!</strong>
              <div className="fs-12 text-muted mt-1">
                The subledger total does not match GL inventory accounts. Difference: <strong>{formatAmount(glReconData.difference)}</strong>
              </div>
            </div>
          </div>
          <Button variant="soft-danger" size="sm" onClick={onInvestigate} className="d-flex align-items-center gap-1">
            <IconifyIcon icon="solar:magnifier-broken" /> Investigate via Ledger
          </Button>
        </Alert>
      )}

      {glReconData && glReconData.reconciled && (
        <Alert variant="success" className="d-flex align-items-center p-3 mb-3 border-0 shadow-sm rounded-3">
          <IconifyIcon icon="solar:check-circle-broken" className="fs-22 text-success me-2" />
          <div>
            <strong className="fs-14 text-dark">GL Reconciled</strong>
            <div className="fs-12 text-muted mt-1">
              Inventory subledger total matches GL inventory accounts. ({glReconData.inventory_account_count} accounts checked).
            </div>
          </div>
        </Alert>
      )}

      {/* Filters */}
      <FilterContainer activeFilterCount={activeFilterCount}>
        <Row className="g-2 align-items-end">
          <Col xs={12} sm={6} md={3}>
            <UniversalSearchableDropdown
              className="w-100"
              options={companyOptions}
              value={company}
              label="Company"
              onChange={(e) => onCompanyChange(e.target.value)}
              placeholder="Select Company"
              showIcon={false}
              required
              truncateLength={30}
            />
          </Col>

          <Col xs={12} sm={6} md={3}>
            <UniversalSearchableDropdown
              className="w-100"
              options={warehouseOptions}
              value={warehouse}
              label="Warehouse"
              onChange={(e) => setWarehouse(e.target.value)}
              placeholder="Select Warehouse"
              showIcon={false}
              disabled={!company}
            />
          </Col>

          {subTab === 'valuation' && (
            <>
              <Col xs={12} sm={6} md={2}>
                <UniversalSearchableDropdown
                  className="w-100"
                  options={statusOptions}
                  value={stockStatus}
                  label="Stock Status"
                  onChange={(e) => setStockStatus(e.target.value)}
                  placeholder="Select Status"
                  showIcon={false}
                  disabled={!company}
                />
              </Col>
              <Col xs={12} sm={6} md={2} className="pb-2">
                <Form.Check
                  type="switch"
                  id="has-stock-analytics-switch"
                  label="In Stock Only"
                  checked={hasStock === 'true'}
                  onChange={(e) => setHasStock(e.target.checked ? 'true' : '')}
                  disabled={!company}
                  className="fs-13 text-muted mb-1"
                />
              </Col>
            </>
          )}

          {subTab === 'abc' && (
            <>
              <Col xs={12} sm={6} md={2}>
                <Form.Group className="w-100">
                  <Form.Label className="fs-12 text-muted mb-1">Date From</Form.Label>
                  <Form.Control
                    type="date"
                    className="form-control-sm"
                    style={{ height: 38 }}
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    disabled={!company}
                  />
                </Form.Group>
              </Col>
              <Col xs={12} sm={6} md={2}>
                <Form.Group className="w-100">
                  <Form.Label className="fs-12 text-muted mb-1">Date To</Form.Label>
                  <Form.Control
                    type="date"
                    className="form-control-sm"
                    style={{ height: 38 }}
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    disabled={!company}
                  />
                </Form.Group>
              </Col>
            </>
          )}
        </Row>

        <Row className="mt-2">
          <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
            <Button
              variant="outline-secondary"
              size="sm"
              onClick={handleResetFilters}
              style={{ height: 38 }}
              className="d-inline-flex align-items-center gap-1"
              disabled={!company}
            >
              <IconifyIcon icon="solar:restart-broken" className="fs-16" /> Reset
            </Button>
          </Col>
        </Row>
      </FilterContainer>

      {/* Sub-tab Navigation */}
      <Tab.Container activeKey={subTab} onSelect={(k) => setSubTab(k || 'valuation')}>
        <div className="border-bottom px-1 pt-3 mb-3">
          <Nav variant="pills" className="gap-2 pb-2">
            <Nav.Item>
              <Nav.Link eventKey="valuation" className="rounded-3 fs-13 d-inline-flex align-items-center gap-1 py-1.5 px-3">
                <IconifyIcon icon="solar:chart-square-broken" /> Valuation
              </Nav.Link>
            </Nav.Item>
            <Nav.Item>
              <Nav.Link eventKey="aging" className="rounded-3 fs-13 d-inline-flex align-items-center gap-1 py-1.5 px-3">
                <IconifyIcon icon="solar:hourglass-broken" /> Aging
              </Nav.Link>
            </Nav.Item>
            <Nav.Item>
              <Nav.Link eventKey="abc" className="rounded-3 fs-13 d-inline-flex align-items-center gap-1 py-1.5 px-3">
                <IconifyIcon icon="solar:ranking-broken" /> ABC Analysis
              </Nav.Link>
            </Nav.Item>
            <Nav.Item>
              <Nav.Link eventKey="gl-recon" className="rounded-3 fs-13 d-inline-flex align-items-center gap-1 py-1.5 px-3">
                <IconifyIcon icon="solar:wallet-money-broken" /> GL Reconciliation
              </Nav.Link>
            </Nav.Item>
          </Nav>
        </div>

        <Tab.Content>
          {/* Valuation Tab */}
          <Tab.Pane eventKey="valuation">
            {loading && !valuationData ? (
              <div className="text-center py-5 text-muted">Loading Valuation Data...</div>
            ) : valuationData ? (
              <>
                <Row className="mb-4">
                  <Col md={12}>
                    <Card className="border shadow-none" style={{ background: cardBg, borderColor }}>
                      <CardBody className="p-3 bg-light rounded-3 d-flex align-items-center justify-content-between">
                        <div>
                          <span className="text-muted fs-12 uppercase fw-semibold">Total Inventory Value</span>
                          <h3 className="mb-0 mt-1 fw-bold text-dark font-monospace">
                            {formatAmount(valuationData.total_value)}
                          </h3>
                        </div>
                        <IconifyIcon icon="solar:chart-bold" className="fs-36 text-primary opacity-50" />
                      </CardBody>
                    </Card>
                  </Col>
                </Row>

                <Row className="g-3 mb-4">
                  {/* Status Chart */}
                  <Col lg={6}>
                    <Card className="border shadow-none h-100" style={{ background: cardBg, borderColor }}>
                      <CardBody className="p-3">
                        <h6 className="card-title fw-bold text-dark mb-3">By Stock Status</h6>
                        {valuationStatusDonutConfig ? (
                          <ReactApexChart
                            options={valuationStatusDonutConfig.options}
                            series={valuationStatusDonutConfig.series}
                            type="donut"
                            height={250}
                          />
                        ) : (
                          <div className="text-center py-5 text-muted">No data available.</div>
                        )}
                      </CardBody>
                    </Card>
                  </Col>

                  {/* Category Chart */}
                  <Col lg={6}>
                    <Card className="border shadow-none h-100" style={{ background: cardBg, borderColor }}>
                      <CardBody className="p-3">
                        <h6 className="card-title fw-bold text-dark mb-3">By Category</h6>
                        {valuationCategoryBarConfig && valuationData.by_category?.length > 0 ? (
                          <ReactApexChart
                            options={valuationCategoryBarConfig.options}
                            series={valuationCategoryBarConfig.series}
                            type="bar"
                            height={250}
                          />
                        ) : (
                          <div className="text-center py-5 text-muted">No data available.</div>
                        )}
                      </CardBody>
                    </Card>
                  </Col>
                </Row>

                <Row className="g-3 mb-4">
                  {/* Warehouse Breakdown */}
                  <Col lg={12}>
                    <Card className="border shadow-none" style={{ background: cardBg, borderColor }}>
                      <CardBody className="p-3">
                        <h6 className="card-title fw-bold text-dark mb-3">Value by Warehouse</h6>
                        <div className="table-responsive" style={{ overflow: 'hidden' }}>
                          <Table size="sm" className="mb-0 border-0 align-middle">
                            <thead>
                              <tr className="bg-light fs-11 text-muted">
                                <th>Warehouse</th>
                                <th className="text-end">Value</th>
                              </tr>
                            </thead>
                            <tbody>
                              {valuationData.by_warehouse?.map((w) => (
                                <tr key={w.warehouse_name} className="fs-12 text-dark">
                                  <td className="fw-semibold">{w.warehouse_name}</td>
                                  <td className="text-end font-monospace fw-semibold">{formatAmount(w.value)}</td>
                                </tr>
                              ))}
                              {(!valuationData.by_warehouse || valuationData.by_warehouse.length === 0) && (
                                <tr>
                                  <td colSpan={2} className="text-center py-3 text-muted">No data.</td>
                                </tr>
                              )}
                            </tbody>
                          </Table>
                        </div>
                      </CardBody>
                    </Card>
                  </Col>
                </Row>

                {/* Item-level Valuation Table */}
                <Card className="border shadow-none" style={{ background: cardBg, borderColor }}>
                  <CardBody className="p-3">
                    <h6 className="card-title fw-bold text-dark mb-3">Item-Level Valuation Breakdown</h6>
                    <div className="table-responsive" style={{ overflow: 'hidden' }}>
                      <Table className="mb-0 align-middle text-nowrap table-hover" style={{ tableLayout: 'fixed', width: '100%' }}>
                        <thead>
                          <tr className="bg-light fs-12 text-muted border-bottom">
                            <th style={{ width: '35%' }}>Item Name / SKU</th>
                            <th style={{ width: '25%' }}>Warehouse</th>
                            <th style={{ width: '15%' }} className="text-center">Status</th>
                            <th style={{ width: '12%' }} className="text-end">Quantity</th>
                            <th style={{ width: '13%' }} className="text-end">Value</th>
                          </tr>
                        </thead>
                        <tbody>
                          {valuationData.items?.map((item, idx) => (
                            <tr key={idx} className="fs-13 text-dark">
                              <td className="text-truncate">
                                <span className="fw-semibold">{item.item_name}</span>
                                <br />
                                <span className="text-muted font-monospace fs-11">{item.item_sku}</span>
                              </td>
                              <td className="text-wrap" style={{ whiteSpace: 'normal' }}>{item.warehouse_name}</td>
                              <td className="text-center">
                                <Badge bg={item.stock_status_val === 'AVAILABLE' ? 'success' : item.stock_status_val === 'QUARANTINE' ? 'warning' : 'danger'}>
                                  {item.stock_status_val}
                                </Badge>
                              </td>
                              <td className="text-end font-monospace">{formatAmount(item.quantity)}</td>
                              <td className="text-end font-monospace fw-semibold">{formatAmount(item.value)}</td>
                            </tr>
                          ))}
                          {(!valuationData.items || valuationData.items.length === 0) && (
                            <tr>
                              <td colSpan={5} className="text-center py-4 text-muted">No items found matching active filters.</td>
                            </tr>
                          )}
                        </tbody>
                      </Table>
                    </div>
                  </CardBody>
                </Card>
              </>
            ) : (
              <div className="text-center py-5 text-muted">Select a company to load valuation statistics.</div>
            )}
          </Tab.Pane>

          {/* Aging Tab */}
          <Tab.Pane eventKey="aging">
            {loading && !agingData ? (
              <div className="text-center py-5 text-muted">Loading Aging Data...</div>
            ) : agingData ? (
              <>
                <h6 className="fw-bold text-dark mb-3">Inventory Aging Summary</h6>
                <Row className="g-3 mb-4">
                  <Col lg={8}>
                    <Card className="border shadow-none h-100" style={{ background: cardBg, borderColor }}>
                      <CardBody className="p-3">
                        <h6 className="card-title fw-bold text-dark mb-3">Aging Distribution</h6>
                        {agingColumnConfig ? (
                          <ReactApexChart
                            options={agingColumnConfig.options}
                            series={agingColumnConfig.series}
                            type="bar"
                            height={250}
                          />
                        ) : (
                          <div className="text-center py-5 text-muted">No aging distribution data available.</div>
                        )}
                      </CardBody>
                    </Card>
                  </Col>
                  <Col lg={4}>
                    <Row className="g-2 h-100">
                      {Object.entries(agingData.buckets || {}).map(([bucketName, value]) => (
                        <Col key={bucketName} xs={12}>
                          <Card className="border shadow-none rounded-3 text-center" style={{ background: cardBg, borderColor }}>
                            <CardBody className="p-3 bg-light">
                              <span className="text-muted fs-12 uppercase fw-semibold">{bucketName} Days</span>
                              <h4 className="mb-0 mt-1 fw-bold text-dark font-monospace">
                                {formatAmount(value)}
                              </h4>
                            </CardBody>
                          </Card>
                        </Col>
                      ))}
                    </Row>
                  </Col>
                </Row>

                {/* Item-level Aging Table */}
                <Card className="border shadow-none" style={{ background: cardBg, borderColor }}>
                  <CardBody className="p-3">
                    <h6 className="card-title fw-bold text-dark mb-3">Item-Level Aging Details</h6>
                    <div className="table-responsive" style={{ overflow: 'hidden' }}>
                      <Table className="mb-0 align-middle text-nowrap table-hover" style={{ tableLayout: 'fixed', width: '100%' }}>
                        <thead>
                          <tr className="bg-light fs-12 text-muted border-bottom">
                            <th style={{ width: '40%' }}>Item Name</th>
                            <th style={{ width: '25%' }}>Warehouse</th>
                            <th style={{ width: '10%' }} className="text-end">Age (Days)</th>
                            <th style={{ width: '12%' }} className="text-end">Quantity</th>
                            <th style={{ width: '13%' }} className="text-end">Value</th>
                          </tr>
                        </thead>
                        <tbody>
                          {agingData.items?.map((item, idx) => (
                            <tr key={idx} className="fs-13 text-dark">
                              <td className="text-wrap" style={{ whiteSpace: 'normal' }}>
                                <span className="fw-semibold">{item.item_name}</span>
                              </td>
                              <td className="text-wrap" style={{ whiteSpace: 'normal' }}>{item.warehouse_name}</td>
                              <td className="text-end font-monospace fw-semibold">{item.age_days}</td>
                              <td className="text-end font-monospace">{formatAmount(item.quantity)}</td>
                              <td className="text-end font-monospace fw-semibold">{formatAmount(item.value)}</td>
                            </tr>
                          ))}
                          {(!agingData.items || agingData.items.length === 0) && (
                            <tr>
                              <td colSpan={5} className="text-center py-4 text-muted">No items found.</td>
                            </tr>
                          )}
                        </tbody>
                      </Table>
                    </div>
                  </CardBody>
                </Card>
              </>
            ) : (
              <div className="text-center py-5 text-muted">Select a company to load aging details.</div>
            )}
          </Tab.Pane>

          {/* ABC Tab */}
          <Tab.Pane eventKey="abc">
            {loading && !abcData ? (
              <div className="text-center py-5 text-muted">Loading ABC Analysis...</div>
            ) : abcData ? (
              <>
                <Row className="mb-4">
                  <Col md={12}>
                    <Card className="border shadow-none bg-light" style={{ background: cardBg, borderColor }}>
                      <CardBody className="p-3 rounded-3 d-flex align-items-center justify-content-between">
                        <div>
                          <span className="text-muted fs-12 uppercase fw-semibold">Total Consumption Value</span>
                          <h4 className="mb-0 mt-1 fw-bold text-dark font-monospace">
                            {formatAmount(abcData.total_consumption_value)}
                          </h4>
                          <span className="text-muted fs-11 mt-1 block">
                            Period: {abcData.period?.from ? new Date(abcData.period.from).toLocaleDateString('en-GB') : ''} to {abcData.period?.to ? new Date(abcData.period.to).toLocaleDateString('en-GB') : ''}
                          </span>
                        </div>
                        <IconifyIcon icon="solar:ranking-bold" className="fs-36 text-primary opacity-50" />
                      </CardBody>
                    </Card>
                  </Col>
                </Row>

                <Row className="mb-4">
                  <Col md={12}>
                    <Card className="border shadow-none" style={{ background: cardBg, borderColor }}>
                      <CardBody className="p-3">
                        <h6 className="card-title fw-bold text-dark mb-3">Pareto Chart (Top 10 Items)</h6>
                        {abcParetoConfig ? (
                          <ReactApexChart
                            options={abcParetoConfig.options}
                            series={abcParetoConfig.series}
                            type="line"
                            height={300}
                          />
                        ) : (
                          <div className="text-center py-5 text-muted">No consumption data for Pareto analysis.</div>
                        )}
                      </CardBody>
                    </Card>
                  </Col>
                </Row>

                {/* ABC Ranked Table */}
                <Card className="border shadow-none" style={{ background: cardBg, borderColor }}>
                  <CardBody className="p-3">
                    <h6 className="card-title fw-bold text-dark mb-3">Item Classification (ABC Class)</h6>
                    <div className="table-responsive" style={{ overflow: 'hidden' }}>
                      <Table className="mb-0 align-middle text-nowrap table-hover" style={{ tableLayout: 'fixed', width: '100%' }}>
                        <thead>
                          <tr className="bg-light fs-12 text-muted border-bottom">
                            <th style={{ width: '10%' }} className="text-center">Class</th>
                            <th style={{ width: '40%' }}>Item Description</th>
                            <th style={{ width: '15%' }} className="text-end">Consumption Qty</th>
                            <th style={{ width: '18%' }} className="text-end">Consumption Value</th>
                            <th style={{ width: '17%' }} className="text-end">Cumulative %</th>
                          </tr>
                        </thead>
                        <tbody>
                          {abcData.items?.map((item, idx) => (
                            <tr key={idx} className="fs-13 text-dark">
                              <td className="text-center">
                                <Badge bg={item.abc_class === 'A' ? 'danger' : item.abc_class === 'B' ? 'warning' : 'success'}>
                                  {item.abc_class}
                                </Badge>
                              </td>
                              <td className="text-truncate">
                                <span className="fw-semibold">{item.item_name}</span>
                                <br />
                                <span className="text-muted font-monospace fs-11">{item.item_sku}</span>
                              </td>
                              <td className="text-end font-monospace">{formatAmount(item.consumption_qty)}</td>
                              <td className="text-end font-monospace fw-semibold">{formatAmount(item.consumption_value)}</td>
                              <td className="text-end font-monospace">{formatNumber(item.cumulative_pct, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%</td>
                            </tr>
                          ))}
                          {(!abcData.items || abcData.items.length === 0) && (
                            <tr>
                              <td colSpan={5} className="text-center py-4 text-muted">No consumption records found for this period.</td>
                            </tr>
                          )}
                        </tbody>
                      </Table>
                    </div>
                  </CardBody>
                </Card>
              </>
            ) : (
              <div className="text-center py-5 text-muted">Select a company to run ABC Analysis.</div>
            )}
          </Tab.Pane>

          {/* GL Reconciliation Tab */}
          <Tab.Pane eventKey="gl-recon">
            {loading && !glReconData ? (
              <div className="text-center py-5 text-muted">Loading GL Reconciliation...</div>
            ) : glReconData ? (
              <>
                {/* KPI Metrics Row */}
                <Row className="g-3 mb-4">
                  <Col xs={12} sm={4}>
                    <Card className="border shadow-none" style={{ background: cardBg, borderColor }}>
                      <CardBody className="p-3 d-flex align-items-center justify-content-between">
                        <div>
                          <span className="text-muted fs-12 uppercase fw-semibold">Subledger Inventory Value</span>
                          <h3 className="mb-0 mt-1 fw-bold text-dark font-monospace">
                            {formatAmount(glReconData.subledger_value)}
                          </h3>
                        </div>
                        <div className="avatar avatar-md bg-soft-primary rounded-circle d-flex align-items-center justify-content-center" style={{ width: 44, height: 44 }}>
                          <IconifyIcon icon="solar:box-bold" className="fs-24 text-primary" />
                        </div>
                      </CardBody>
                    </Card>
                  </Col>

                  <Col xs={12} sm={4}>
                    <Card className="border shadow-none" style={{ background: cardBg, borderColor }}>
                      <CardBody className="p-3 d-flex align-items-center justify-content-between">
                        <div>
                          <span className="text-muted fs-12 uppercase fw-semibold">GL Accounts Value</span>
                          <h3 className="mb-0 mt-1 fw-bold text-dark font-monospace">
                            {formatAmount(glReconData.gl_inventory_value)}
                          </h3>
                        </div>
                        <div className="avatar avatar-md bg-soft-success rounded-circle d-flex align-items-center justify-content-center" style={{ width: 44, height: 44 }}>
                          <IconifyIcon icon="solar:wallet-bold" className="fs-24 text-success" />
                        </div>
                      </CardBody>
                    </Card>
                  </Col>

                  <Col xs={12} sm={4}>
                    <Card className={`border shadow-none ${!glReconData.reconciled ? 'border-danger border-opacity-50' : 'border-success border-opacity-50'}`} style={{ background: cardBg }}>
                      <CardBody className="p-3 d-flex align-items-center justify-content-between">
                        <div>
                          <span className="text-muted fs-12 uppercase fw-semibold">Reconciliation Difference</span>
                          <h3 className={`mb-0 mt-1 fw-bold font-monospace ${!glReconData.reconciled ? 'text-danger' : 'text-success'}`}>
                            {formatAmount(glReconData.difference)}
                          </h3>
                        </div>
                        <div className={`avatar avatar-md rounded-circle d-flex align-items-center justify-content-center ${!glReconData.reconciled ? 'bg-soft-danger' : 'bg-soft-success'}`} style={{ width: 44, height: 44 }}>
                          <IconifyIcon 
                            icon={!glReconData.reconciled ? "solar:danger-bold" : "solar:check-circle-bold"} 
                            className={`fs-24 ${!glReconData.reconciled ? 'text-danger' : 'text-success'}`} 
                          />
                        </div>
                      </CardBody>
                    </Card>
                  </Col>
                </Row>

                <Row className="g-3">
                  <Col lg={7}>
                    <Card className="border shadow-none h-100" style={{ background: cardBg, borderColor }}>
                      <CardBody className="p-4 d-flex flex-column justify-content-between">
                        <div>
                          <h6 className="fw-bold text-dark mb-4">GL Balance Reconciliation Check</h6>
                          <div className="d-flex flex-column gap-3">
                            <div className="d-flex justify-content-between align-items-center py-2 border-bottom">
                              <span className="text-muted fs-13">Reconciliation Status</span>
                              <Badge bg={glReconData.reconciled ? 'success' : 'danger'} className="fw-semibold px-2 py-1 fs-11">
                                {glReconData.reconciled ? 'Fully Reconciled' : 'Out of Balance'}
                              </Badge>
                            </div>
                            <div className="d-flex justify-content-between align-items-center py-2 border-bottom">
                              <span className="text-muted fs-13">General Ledger Accounts Inspected</span>
                              <span className="text-dark fw-semibold font-monospace fs-13">{glReconData.inventory_account_count} Accounts</span>
                            </div>
                          </div>
                        </div>

                        {glReconData.note && (
                          <div className="mt-4 p-3 bg-light rounded-3 text-muted fs-12 lh-base border">
                            <div className="d-flex align-items-start gap-2">
                              <IconifyIcon icon="solar:info-square-bold" className="mt-0.5 fs-16 text-primary flex-shrink-0" />
                              <span>{glReconData.note}</span>
                            </div>
                          </div>
                        )}
                      </CardBody>
                    </Card>
                  </Col>

                  <Col lg={5}>
                    <Card 
                      className={`border shadow-none border-start border-4 h-100 ${!glReconData.reconciled ? 'border-start-danger' : 'border-start-success'}`} 
                      style={{ background: cardBg, borderColor }}
                    >
                      <CardBody className="p-4 d-flex flex-column justify-content-between">
                        <div>
                          <div className="d-flex align-items-center gap-2 mb-3">
                            <IconifyIcon 
                              icon={!glReconData.reconciled ? "solar:magnifier-broken" : "solar:check-circle-broken"} 
                              className={`fs-24 ${!glReconData.reconciled ? 'text-danger' : 'text-success'}`} 
                            />
                            <h6 className="fw-bold text-dark mb-0">
                              {!glReconData.reconciled ? 'Investigate Discrepancies' : 'System Healthy'}
                            </h6>
                          </div>
                          
                          <p className="text-muted fs-13 lh-base mb-3">
                            {!glReconData.reconciled 
                              ? 'A non-zero reconciliation difference indicates unmatched transactions between the subledger stock movements and General Ledger postings.'
                              : 'No discrepancies detected. Subledger valuations match General Ledger category balances.'}
                          </p>

                          {!glReconData.reconciled && (
                            <div className="fs-12 text-muted mt-2">
                              <div className="d-flex align-items-center gap-2 mb-2">
                                <IconifyIcon icon="solar:check-circle-bold" className="text-danger flex-shrink-0" />
                                <span>Check for unposted Journal Vouchers.</span>
                              </div>
                              <div className="d-flex align-items-center gap-2 mb-2">
                                <IconifyIcon icon="solar:check-circle-bold" className="text-danger flex-shrink-0" />
                                <span>Inspect manual journals direct to stock GL codes.</span>
                              </div>
                              <div className="d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:check-circle-bold" className="text-danger flex-shrink-0" />
                                <span>Review recent QC write-offs or scrap entries.</span>
                              </div>
                            </div>
                          )}
                        </div>

                        <Button 
                          variant={!glReconData.reconciled ? "danger" : "outline-secondary"} 
                          className="w-100 mt-4 d-flex align-items-center justify-content-center gap-2" 
                          onClick={onInvestigate}
                        >
                          <IconifyIcon icon="solar:bill-list-broken" /> Open Stock Ledger Audit Trail
                        </Button>
                      </CardBody>
                    </Card>
                  </Col>
                </Row>
              </>
            ) : (
              <div className="text-center py-5 text-muted">Select a company to load GL Reconciliation ledger data.</div>
            )}
          </Tab.Pane>
        </Tab.Content>
      </Tab.Container>
    </div>
  )
}

export default StockAnalyticsTab
