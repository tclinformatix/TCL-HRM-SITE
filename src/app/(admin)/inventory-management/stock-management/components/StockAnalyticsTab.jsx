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

const CHART_FONT_FAMILY = 'Outfit, Inter, sans-serif'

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

  // Curated premium color palettes (HSL-based tailored colors)
  const cardBg = isDark ? '#111827' : '#ffffff'
  const textColor = isDark ? '#f3f4f6' : '#111827'
  const labelColor = isDark ? '#9ca3af' : '#4b5563'
  const gridColor = isDark ? '#374151' : '#f3f4f6'
  const borderColor = isDark ? '#1f2937' : '#e5e7eb'

  // Tab State (valuation, aging, abc, gl-recon)
  const [subTab, setSubTab] = useState('valuation')

  // Filter States
  const [warehouse, setWarehouse] = useState('')
  const [stockStatus, setStockStatus] = useState('')
  const [hasStock, setHasStock] = useState('true')
  const [dateFrom, setDateFrom] = useState(() => {
    const d = new Date()
    d.setFullYear(d.getFullYear() - 1)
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
    d.setFullYear(d.getFullYear() - 1)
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
      AVAILABLE: '#10b981', 
      QUARANTINE: '#f59e0b', 
      REJECTED: '#ef4444', 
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
          width: 3,
          colors: [cardBg],
        },
        legend: {
          position: 'right',
          labels: {
            colors: labelColor,
            useSeriesColors: false,
          },
          fontFamily: CHART_FONT_FAMILY,
          fontSize: '13px',
          markers: {
            radius: 12,
          },
        },
        dataLabels: {
          enabled: true,
          style: {
            fontFamily: CHART_FONT_FAMILY,
            fontWeight: 'bold',
          },
          dropShadow: {
            enabled: false,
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
              size: '72%',
              labels: {
                show: true,
                value: {
                  show: true,
                  fontSize: '18px',
                  fontFamily: CHART_FONT_FAMILY,
                  fontWeight: 'bold',
                  color: textColor,
                  formatter: (val) => formatAmount(val),
                },
                total: {
                  show: true,
                  label: 'Total Value',
                  color: labelColor,
                  fontFamily: CHART_FONT_FAMILY,
                  fontSize: '12px',
                  fontWeight: 600,
                  formatter: () => formatAmount(valuationData.total_value),
                },
              },
            },
          },
        },
      },
    }
  }, [valuationData, isDark, cardBg, labelColor, textColor, formatAmount])

  // Valuation Category Bar Options
  const valuationCategoryBarConfig = useMemo(() => {
    if (!valuationData || !valuationData.by_category) return null
    const categories = valuationData.by_category.map(c => c.category || 'Uncategorized')
    const values = valuationData.by_category.map(c => Number(c.value))

    return {
      series: [{ name: 'Valuation', data: values }],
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
            barHeight: '50%',
            borderRadius: 6,
            dataLabels: {
              position: 'bottom',
            },
          },
        },
        theme: {
          mode: isDark ? 'dark' : 'light',
        },
        colors: ['#8b5cf6'],
        xaxis: {
          categories,
          labels: {
            style: { 
              colors: labelColor,
              fontFamily: CHART_FONT_FAMILY,
            },
            formatter: (val) => formatAmount(val),
          },
        },
        yaxis: {
          labels: {
            style: { 
              colors: labelColor,
              fontFamily: CHART_FONT_FAMILY,
              fontWeight: 500,
            },
          },
        },
        grid: {
          borderColor: gridColor,
          strokeDashArray: 5,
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
            columnWidth: '42%',
            borderRadius: 6,
            distributed: true,
            dataLabels: {
              position: 'top',
            },
          },
        },
        theme: {
          mode: isDark ? 'dark' : 'light',
        },
        colors: ['#4f46e5', '#10b981', '#f59e0b', '#ef4444'], 
        dataLabels: {
          enabled: true,
          formatter: (val) => formatAmount(val),
          offsetY: -20,
          style: {
            fontSize: '11px',
            fontFamily: CHART_FONT_FAMILY,
            colors: [textColor],
          },
        },
        xaxis: {
          categories: ['0-30 Days', '31-60 Days', '61-90 Days', '90+ Days'],
          labels: {
            style: { 
              colors: labelColor,
              fontFamily: CHART_FONT_FAMILY,
              fontWeight: 500,
            },
          },
        },
        yaxis: {
          labels: {
            style: { 
              colors: labelColor,
              fontFamily: CHART_FONT_FAMILY,
            },
            formatter: (val) => formatAmount(val),
          },
        },
        grid: {
          borderColor: gridColor,
          strokeDashArray: 5,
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
  }, [agingData, isDark, labelColor, gridColor, textColor, formatAmount])

  // ABC Analysis Pareto Chart Options
  const abcParetoConfig = useMemo(() => {
    if (!abcData || !abcData.items || abcData.items.length === 0) return null
    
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
          width: [0, 4],
          curve: 'smooth',
        },
        theme: {
          mode: isDark ? 'dark' : 'light',
        },
        colors: ['#4f46e5', '#ec4899'],
        plotOptions: {
          bar: {
            columnWidth: '38%',
            borderRadius: 6,
          },
        },
        xaxis: {
          categories,
          labels: {
            style: { 
              colors: labelColor,
              fontFamily: CHART_FONT_FAMILY,
            },
          },
        },
        yaxis: [
          {
            title: {
              text: 'Consumption Value',
              style: { 
                color: labelColor,
                fontFamily: CHART_FONT_FAMILY,
                fontWeight: 600,
              },
            },
            labels: {
              style: { colors: labelColor },
              formatter: (val) => formatAmount(val),
            },
          },
          {
            opposite: true,
            title: {
              text: 'Cumulative Percent (%)',
              style: { 
                color: labelColor,
                fontFamily: CHART_FONT_FAMILY,
                fontWeight: 600,
              },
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
          strokeDashArray: 5,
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
      {/* Import Google Font for Ultra Premium Analytics Feel */}
      <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&display=swap" rel="stylesheet" />
      
      <style>{`
        .analytics-card-title {
          font-family: 'Outfit', sans-serif;
          letter-spacing: 0.5px;
        }
        .analytics-tab-container {
          background: ${isDark ? 'rgba(31, 41, 55, 0.4)' : 'rgba(243, 244, 246, 0.8)'};
          backdrop-filter: blur(10px);
          border: 1px solid ${borderColor};
          padding: 5px;
          border-radius: 30px;
          display: inline-flex;
          align-items: center;
          margin-bottom: 24px;
          box-shadow: 0 4px 20px -5px rgba(0, 0, 0, 0.05);
        }
        .analytics-pill-tab {
          border: none !important;
          margin-bottom: 0 !important;
          padding-bottom: 0 !important;
          gap: 4px !important;
        }
        .analytics-pill-tab .nav-item {
          margin: 0;
        }
        .analytics-pill-tab .nav-link {
          font-family: 'Outfit', sans-serif;
          font-weight: 600;
          font-size: 13px;
          color: ${labelColor} !important;
          padding: 8px 18px;
          border-radius: 25px;
          border: none;
          transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
          background: transparent;
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .analytics-pill-tab .nav-link:hover {
          color: #4f46e5 !important;
          background: ${isDark ? 'rgba(79, 70, 229, 0.15)' : 'rgba(79, 70, 229, 0.08)'};
        }
        .analytics-pill-tab .nav-link.active {
          background: linear-gradient(135deg, #4f46e5 0%, #6366f1 100%) !important;
          color: #ffffff !important;
          box-shadow: 0 4px 12px rgba(79, 70, 229, 0.35);
        }
        .kpi-gradient-1 {
          background: linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%);
        }
        [data-bs-theme="dark"] .kpi-gradient-1 {
          background: linear-gradient(135deg, #1e1b4b 0%, #111827 100%);
        }
        .kpi-gradient-2 {
          background: linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%);
        }
        [data-bs-theme="dark"] .kpi-gradient-2 {
          background: linear-gradient(135deg, #064e3b 0%, #111827 100%);
        }
        .kpi-gradient-3-danger {
          background: linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%);
        }
        [data-bs-theme="dark"] .kpi-gradient-3-danger {
          background: linear-gradient(135deg, #451a03 0%, #111827 100%);
        }
        .kpi-gradient-3-success {
          background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%);
        }
        [data-bs-theme="dark"] .kpi-gradient-3-success {
          background: linear-gradient(135deg, #172554 0%, #111827 100%);
        }
      `}</style>

      {/* GL Recon Alert Banner */}
      {glReconData && !glReconData.reconciled && (
        <Alert variant="danger" className="d-flex align-items-center justify-content-between p-3 mb-3 border-0 shadow-sm rounded-4">
          <div className="d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:danger-broken" className="fs-24 text-danger animate-pulse" />
            <div>
              <strong className="fs-15 text-dark analytics-card-title">GL Reconciliation Mismatch!</strong>
              <div className="fs-12 text-muted mt-1">
                The subledger total does not match GL inventory accounts. Difference: <strong>{formatAmount(glReconData.difference)}</strong>
              </div>
            </div>
          </div>
          <Button variant="soft-danger" size="sm" onClick={onInvestigate} className="d-flex align-items-center gap-1 rounded-3">
            <IconifyIcon icon="solar:magnifier-broken" /> Investigate Ledger
          </Button>
        </Alert>
      )}

      {glReconData && glReconData.reconciled && (
        <Alert variant="success" className="d-flex align-items-center p-3 mb-3 border-0 shadow-sm rounded-4">
          <IconifyIcon icon="solar:check-circle-broken" className="fs-24 text-success me-2" />
          <div>
            <strong className="fs-15 text-dark analytics-card-title">GL Reconciled</strong>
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
              className="d-inline-flex align-items-center gap-1 rounded-3"
              disabled={!company}
            >
              <IconifyIcon icon="solar:restart-broken" className="fs-16" /> Reset
            </Button>
          </Col>
        </Row>
      </FilterContainer>

      {/* Sub-tab Navigation */}
      <Tab.Container activeKey={subTab} onSelect={(k) => setSubTab(k || 'valuation')}>
        <div className="analytics-tab-container">
          <Nav variant="pills" className="analytics-pill-tab">
            <Nav.Item>
              <Nav.Link eventKey="valuation">
                <IconifyIcon icon="solar:chart-square-broken" className="fs-16" /> Valuation
              </Nav.Link>
            </Nav.Item>
            <Nav.Item>
              <Nav.Link eventKey="aging">
                <IconifyIcon icon="solar:hourglass-broken" className="fs-16" /> Aging
              </Nav.Link>
            </Nav.Item>
            <Nav.Item>
              <Nav.Link eventKey="abc">
                <IconifyIcon icon="solar:ranking-broken" className="fs-16" /> ABC Analysis
              </Nav.Link>
            </Nav.Item>
            <Nav.Item>
              <Nav.Link eventKey="gl-recon">
                <IconifyIcon icon="solar:wallet-money-broken" className="fs-16" /> GL Reconciliation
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
                    <Card className="border shadow-none rounded-4 kpi-gradient-1">
                      <CardBody className="p-4 d-flex align-items-center justify-content-between">
                        <div>
                          <span className="text-muted fs-11 uppercase fw-bold tracking-wider">Total Inventory Value</span>
                          <h2 className="mb-0 mt-1 fw-extrabold text-primary font-monospace" style={{ fontSize: '32px', fontFamily: 'Outfit, sans-serif' }}>
                            {formatAmount(valuationData.total_value)}
                          </h2>
                        </div>
                        <div className="bg-soft-primary p-3 rounded-4 d-flex align-items-center justify-content-center" style={{ width: '60px', height: '60px' }}>
                          <IconifyIcon icon="solar:chart-bold" className="fs-32 text-primary" />
                        </div>
                      </CardBody>
                    </Card>
                  </Col>
                </Row>

                <Row className="g-4 mb-4">
                  {/* Status Chart */}
                  <Col lg={6}>
                    <Card className="border shadow-none rounded-4 h-100" style={{ background: cardBg, borderColor }}>
                      <CardBody className="p-4">
                        <h5 className="card-title fw-bold text-dark mb-4 analytics-card-title">Stock Valuation by Status</h5>
                        {valuationStatusDonutConfig ? (
                          <div style={{ minHeight: '270px' }}>
                            <ReactApexChart
                              options={valuationStatusDonutConfig.options}
                              series={valuationStatusDonutConfig.series}
                              type="donut"
                              height={270}
                            />
                          </div>
                        ) : (
                          <div className="text-center py-5 text-muted">No data available.</div>
                        )}
                      </CardBody>
                    </Card>
                  </Col>

                  {/* Category Chart */}
                  <Col lg={6}>
                    <Card className="border shadow-none rounded-4 h-100" style={{ background: cardBg, borderColor }}>
                      <CardBody className="p-4">
                        <h5 className="card-title fw-bold text-dark mb-4 analytics-card-title">Stock Valuation by Category</h5>
                        {valuationCategoryBarConfig && valuationData.by_category?.length > 0 ? (
                          <div style={{ minHeight: '270px' }}>
                            <ReactApexChart
                              options={valuationCategoryBarConfig.options}
                              series={valuationCategoryBarConfig.series}
                              type="bar"
                              height={270}
                            />
                          </div>
                        ) : (
                          <div className="text-center py-5 text-muted">No data available.</div>
                        )}
                      </CardBody>
                    </Card>
                  </Col>
                </Row>

                <Row className="g-4 mb-4">
                  {/* Warehouse Breakdown */}
                  <Col lg={12}>
                    <Card className="border shadow-none rounded-4" style={{ background: cardBg, borderColor }}>
                      <CardBody className="p-4">
                        <h5 className="card-title fw-bold text-dark mb-4 analytics-card-title">Stock Valuation by Warehouse</h5>
                        <div className="table-responsive" style={{ overflow: 'hidden' }}>
                          <Table size="md" className="mb-0 table-hover align-middle border-0">
                            <thead>
                              <tr className="bg-light fs-12 text-muted border-bottom">
                                <th className="py-2.5">Warehouse Name</th>
                                <th className="text-end py-2.5">Total Valuation</th>
                              </tr>
                            </thead>
                            <tbody>
                              {valuationData.by_warehouse?.map((w) => (
                                <tr key={w.warehouse_name} className="fs-13 text-dark border-bottom">
                                  <td className="fw-semibold py-2.5">{w.warehouse_name}</td>
                                  <td className="text-end font-monospace fw-bold py-2.5 text-primary">{formatAmount(w.value)}</td>
                                </tr>
                              ))}
                              {(!valuationData.by_warehouse || valuationData.by_warehouse.length === 0) && (
                                <tr>
                                  <td colSpan={2} className="text-center py-3 text-muted">No warehouse data.</td>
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
                <Card className="border shadow-none rounded-4" style={{ background: cardBg, borderColor }}>
                  <CardBody className="p-4">
                    <h5 className="card-title fw-bold text-dark mb-4 analytics-card-title">Detailed Item-Level Valuation Breakdown</h5>
                    <div className="table-responsive" style={{ overflow: 'hidden' }}>
                      <Table className="mb-0 align-middle text-nowrap table-hover" style={{ tableLayout: 'fixed', width: '100%' }}>
                        <thead>
                          <tr className="bg-light fs-12 text-muted border-bottom">
                            <th style={{ width: '35%', className: 'py-2.5' }}>Item Name / SKU</th>
                            <th style={{ width: '25%', className: 'py-2.5' }}>Warehouse Location</th>
                            <th style={{ width: '15%', className: 'py-2.5' }} className="text-center">Status</th>
                            <th style={{ width: '12%', className: 'py-2.5' }} className="text-end">Quantity</th>
                            <th style={{ width: '13%', className: 'py-2.5' }} className="text-end">Valuation</th>
                          </tr>
                        </thead>
                        <tbody>
                          {valuationData.items?.map((item, idx) => (
                            <tr key={idx} className="fs-13 text-dark border-bottom">
                              <td className="text-truncate py-2.5">
                                <span className="fw-bold">{item.item_name}</span>
                                <br />
                                <span className="text-muted font-monospace fs-11">SKU: {item.item_sku}</span>
                              </td>
                              <td className="text-wrap py-2.5" style={{ whiteSpace: 'normal' }}>{item.warehouse_name}</td>
                              <td className="text-center py-2.5">
                                <Badge bg={item.stock_status_val === 'AVAILABLE' ? 'success' : item.stock_status_val === 'QUARANTINE' ? 'warning' : 'danger'} className="px-2 py-1">
                                  {item.stock_status_val}
                                </Badge>
                              </td>
                              <td className="text-end font-monospace py-2.5">{formatAmount(item.quantity)}</td>
                              <td className="text-end font-monospace fw-bold text-primary py-2.5">{formatAmount(item.value)}</td>
                            </tr>
                          ))}
                          {(!valuationData.items || valuationData.items.length === 0) && (
                            <tr>
                              <td colSpan={5} className="text-center py-4 text-muted">No items match the active filters.</td>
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
                <h5 className="fw-bold text-dark mb-4 analytics-card-title">Inventory Aging Analysis</h5>
                <Row className="g-4 mb-4">
                  <Col lg={8}>
                    <Card className="border shadow-none rounded-4 h-100" style={{ background: cardBg, borderColor }}>
                      <CardBody className="p-4">
                        <h5 className="card-title fw-bold text-dark mb-4 analytics-card-title">Value Distribution by Age</h5>
                        {agingColumnConfig ? (
                          <div style={{ minHeight: '270px' }}>
                            <ReactApexChart
                              options={agingColumnConfig.options}
                              series={agingColumnConfig.series}
                              type="bar"
                              height={270}
                            />
                          </div>
                        ) : (
                          <div className="text-center py-5 text-muted">No aging distribution data.</div>
                        )}
                      </CardBody>
                    </Card>
                  </Col>
                  
                  <Col lg={4}>
                    <Row className="g-3 h-100">
                      {Object.entries(agingData.buckets || {}).map(([bucketName, value]) => (
                        <Col key={bucketName} xs={12}>
                          <Card className="border shadow-none rounded-4 text-center" style={{ background: cardBg, borderColor }}>
                            <CardBody className="p-3 bg-light rounded-4">
                              <span className="text-muted fs-11 uppercase fw-bold tracking-wider">{bucketName} Days</span>
                              <h3 className="mb-0 mt-1 fw-extrabold text-dark font-monospace" style={{ fontFamily: 'Outfit, sans-serif' }}>
                                {formatAmount(value)}
                              </h3>
                            </CardBody>
                          </Card>
                        </Col>
                      ))}
                    </Row>
                  </Col>
                </Row>

                {/* Item-level Aging Table */}
                <Card className="border shadow-none rounded-4" style={{ background: cardBg, borderColor }}>
                  <CardBody className="p-4">
                    <h5 className="card-title fw-bold text-dark mb-4 analytics-card-title">Detailed Item-Level Aging Records</h5>
                    <div className="table-responsive" style={{ overflow: 'hidden' }}>
                      <Table className="mb-0 align-middle text-nowrap table-hover" style={{ tableLayout: 'fixed', width: '100%' }}>
                        <thead>
                          <tr className="bg-light fs-12 text-muted border-bottom">
                            <th style={{ width: '40%', className: 'py-2.5' }}>Item Details</th>
                            <th style={{ width: '25%', className: 'py-2.5' }}>Warehouse</th>
                            <th style={{ width: '10%', className: 'py-2.5' }} className="text-end">Age (Days)</th>
                            <th style={{ width: '12%', className: 'py-2.5' }} className="text-end">Quantity</th>
                            <th style={{ width: '13%', className: 'py-2.5' }} className="text-end">Valuation</th>
                          </tr>
                        </thead>
                        <tbody>
                          {agingData.items?.map((item, idx) => (
                            <tr key={idx} className="fs-13 text-dark border-bottom">
                              <td className="text-wrap py-2.5" style={{ whiteSpace: 'normal' }}>
                                <span className="fw-bold">{item.item_name}</span>
                              </td>
                              <td className="text-wrap py-2.5" style={{ whiteSpace: 'normal' }}>{item.warehouse_name}</td>
                              <td className="text-end font-monospace fw-bold py-2.5 text-danger">{item.age_days} Days</td>
                              <td className="text-end font-monospace py-2.5">{formatAmount(item.quantity)}</td>
                              <td className="text-end font-monospace fw-bold py-2.5">{formatAmount(item.value)}</td>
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
                    <Card className="border shadow-none rounded-4 kpi-gradient-1">
                      <CardBody className="p-4 d-flex align-items-center justify-content-between">
                        <div>
                          <span className="text-muted fs-11 uppercase fw-bold tracking-wider">Total Consumption Value</span>
                          <h2 className="mb-0 mt-1 fw-extrabold text-primary font-monospace" style={{ fontSize: '32px', fontFamily: 'Outfit, sans-serif' }}>
                            {formatAmount(abcData.total_consumption_value)}
                          </h2>
                          <span className="text-muted fs-11 mt-2 d-block">
                            Reporting Period: {abcData.period?.from ? new Date(abcData.period.from).toLocaleDateString('en-GB') : ''} to {abcData.period?.to ? new Date(abcData.period.to).toLocaleDateString('en-GB') : ''}
                          </span>
                        </div>
                        <div className="bg-soft-primary p-3 rounded-4 d-flex align-items-center justify-content-center" style={{ width: '60px', height: '60px' }}>
                          <IconifyIcon icon="solar:ranking-bold" className="fs-32 text-primary" />
                        </div>
                      </CardBody>
                    </Card>
                  </Col>
                </Row>

                <Row className="mb-4">
                  <Col md={12}>
                    <Card className="border shadow-none rounded-4" style={{ background: cardBg, borderColor }}>
                      <CardBody className="p-4">
                        <h5 className="card-title fw-bold text-dark mb-4 analytics-card-title">Consumption Analysis & Pareto Distribution</h5>
                        {abcParetoConfig ? (
                          <div style={{ minHeight: '300px' }}>
                            <ReactApexChart
                              options={abcParetoConfig.options}
                              series={abcParetoConfig.series}
                              type="line"
                              height={300}
                            />
                          </div>
                        ) : (
                          <div className="text-center py-5 text-muted">No consumption logs for this period.</div>
                        )}
                      </CardBody>
                    </Card>
                  </Col>
                </Row>

                {/* ABC Ranked Table */}
                <Card className="border shadow-none rounded-4" style={{ background: cardBg, borderColor }}>
                  <CardBody className="p-4">
                    <h5 className="card-title fw-bold text-dark mb-4 analytics-card-title">Inventory ABC Classification List</h5>
                    <div className="table-responsive" style={{ overflow: 'hidden' }}>
                      <Table className="mb-0 align-middle text-nowrap table-hover" style={{ tableLayout: 'fixed', width: '100%' }}>
                        <thead>
                          <tr className="bg-light fs-12 text-muted border-bottom">
                            <th style={{ width: '12%', className: 'py-2.5' }} className="text-center">ABC Class</th>
                            <th style={{ width: '38%', className: 'py-2.5' }}>Item Details</th>
                            <th style={{ width: '15%', className: 'py-2.5' }} className="text-end">Consumption Qty</th>
                            <th style={{ width: '18%', className: 'py-2.5' }} className="text-end">Consumption Value</th>
                            <th style={{ width: '17%', className: 'py-2.5' }} className="text-end">Cumulative %</th>
                          </tr>
                        </thead>
                        <tbody>
                          {abcData.items?.map((item, idx) => (
                            <tr key={idx} className="fs-13 text-dark border-bottom">
                              <td className="text-center py-2.5">
                                <Badge 
                                  bg={item.abc_class === 'A' ? 'danger' : item.abc_class === 'B' ? 'warning' : 'success'} 
                                  className="px-2.5 py-1.5 fs-11"
                                >
                                  Class {item.abc_class}
                                </Badge>
                              </td>
                              <td className="text-truncate py-2.5">
                                <span className="fw-bold">{item.item_name}</span>
                                <br />
                                <span className="text-muted font-monospace fs-11">SKU: {item.item_sku}</span>
                              </td>
                              <td className="text-end font-monospace py-2.5">{formatAmount(item.consumption_qty)}</td>
                              <td className="text-end font-monospace fw-bold py-2.5">{formatAmount(item.consumption_value)}</td>
                              <td className="text-end font-monospace py-2.5">{formatNumber(item.cumulative_pct, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%</td>
                            </tr>
                          ))}
                          {(!abcData.items || abcData.items.length === 0) && (
                            <tr>
                              <td colSpan={5} className="text-center py-4 text-muted">No inventory consumption logs.</td>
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
                <Row className="g-4 mb-4">
                  <Col xs={12} sm={4}>
                    <Card className="border shadow-none rounded-4 kpi-gradient-3-success">
                      <CardBody className="p-4 d-flex align-items-center justify-content-between">
                        <div>
                          <span className="text-muted fs-11 uppercase fw-bold tracking-wider">Subledger Inventory Value</span>
                          <h3 className="mb-0 mt-1 fw-extrabold text-dark font-monospace" style={{ fontFamily: 'Outfit, sans-serif' }}>
                            {formatAmount(glReconData.subledger_value)}
                          </h3>
                        </div>
                        <div className="avatar avatar-md bg-soft-primary rounded-circle d-flex align-items-center justify-content-center" style={{ width: 48, height: 48 }}>
                          <IconifyIcon icon="solar:box-bold" className="fs-24 text-primary" />
                        </div>
                      </CardBody>
                    </Card>
                  </Col>

                  <Col xs={12} sm={4}>
                    <Card className="border shadow-none rounded-4 kpi-gradient-3-success">
                      <CardBody className="p-4 d-flex align-items-center justify-content-between">
                        <div>
                          <span className="text-muted fs-11 uppercase fw-bold tracking-wider">General Ledger Value</span>
                          <h3 className="mb-0 mt-1 fw-extrabold text-dark font-monospace" style={{ fontFamily: 'Outfit, sans-serif' }}>
                            {formatAmount(glReconData.gl_inventory_value)}
                          </h3>
                        </div>
                        <div className="avatar avatar-md bg-soft-success rounded-circle d-flex align-items-center justify-content-center" style={{ width: 48, height: 48 }}>
                          <IconifyIcon icon="solar:wallet-bold" className="fs-24 text-success" />
                        </div>
                      </CardBody>
                    </Card>
                  </Col>

                  <Col xs={12} sm={4}>
                    <Card className={`border shadow-none rounded-4 ${!glReconData.reconciled ? 'kpi-gradient-3-danger border-danger border-opacity-50' : 'kpi-gradient-3-success border-success border-opacity-50'}`}>
                      <CardBody className="p-4 d-flex align-items-center justify-content-between">
                        <div>
                          <span className="text-muted fs-11 uppercase fw-bold tracking-wider">Reconciliation Difference</span>
                          <h3 className={`mb-0 mt-1 fw-extrabold font-monospace ${!glReconData.reconciled ? 'text-danger' : 'text-success'}`} style={{ fontFamily: 'Outfit, sans-serif' }}>
                            {formatAmount(glReconData.difference)}
                          </h3>
                        </div>
                        <div className={`avatar avatar-md rounded-circle d-flex align-items-center justify-content-center ${!glReconData.reconciled ? 'bg-soft-danger animate-pulse' : 'bg-soft-success'}`} style={{ width: 48, height: 48 }}>
                          <IconifyIcon 
                            icon={!glReconData.reconciled ? "solar:danger-bold" : "solar:check-circle-bold"} 
                            className={`fs-24 ${!glReconData.reconciled ? 'text-danger' : 'text-success'}`} 
                          />
                        </div>
                      </CardBody>
                    </Card>
                  </Col>
                </Row>

                <Row className="g-4">
                  <Col lg={7}>
                    <Card className="border shadow-none rounded-4 h-100" style={{ background: cardBg, borderColor }}>
                      <CardBody className="p-4 d-flex flex-column justify-content-between">
                        <div>
                          <h5 className="fw-bold text-dark mb-4 analytics-card-title">General Ledger Audit Status</h5>
                          <div className="d-flex flex-column gap-3">
                            <div className="d-flex justify-content-between align-items-center py-2.5 border-bottom">
                              <span className="text-muted fs-13">Reconciliation Status</span>
                              <Badge bg={glReconData.reconciled ? 'success' : 'danger'} className="fw-bold px-3 py-1.5 fs-11">
                                {glReconData.reconciled ? 'FULLY RECONCILED' : 'OUT OF BALANCE'}
                              </Badge>
                            </div>
                            <div className="d-flex justify-content-between align-items-center py-2.5 border-bottom">
                              <span className="text-muted fs-13">GL Code Accounts Audited</span>
                              <span className="text-dark fw-bold font-monospace fs-13">{glReconData.inventory_account_count} Accounts</span>
                            </div>
                          </div>
                        </div>

                        {glReconData.note && (
                          <div className="mt-4 p-3 bg-light rounded-4 text-muted fs-12 lh-base border border-dashed border-primary">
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
                      className={`border shadow-none border-start border-4 rounded-4 h-100 ${!glReconData.reconciled ? 'border-start-danger' : 'border-start-success'}`} 
                      style={{ background: cardBg, borderColor }}
                    >
                      <CardBody className="p-4 d-flex flex-column justify-content-between">
                        <div>
                          <div className="d-flex align-items-center gap-2 mb-3">
                            <IconifyIcon 
                              icon={!glReconData.reconciled ? "solar:magnifier-broken" : "solar:check-circle-broken"} 
                              className={`fs-24 ${!glReconData.reconciled ? 'text-danger' : 'text-success'}`} 
                            />
                            <h5 className="fw-bold text-dark mb-0 analytics-card-title">
                              {!glReconData.reconciled ? 'Discrepancy Diagnostics' : 'Subledger Health'}
                            </h5>
                          </div>
                          
                          <p className="text-muted fs-13 lh-base mb-3">
                            {!glReconData.reconciled 
                              ? 'The inventory ledger records do not match the General Ledger account lines. Use the diagnostics below to identify matching errors.'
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
                          className="w-100 mt-4 d-flex align-items-center justify-content-center gap-2 rounded-3 py-2 fw-semibold" 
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
