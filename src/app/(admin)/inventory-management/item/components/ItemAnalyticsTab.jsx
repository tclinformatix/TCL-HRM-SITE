'use client'

import { useState, useEffect, useMemo } from 'react'
import dynamic from 'next/dynamic'
import { Row, Col, Card, CardBody, Badge, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import FilterContainer from '@/components/FilterContainer'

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

const ItemAnalyticsTab = ({ companyId, companyOptions = [], onCompanyChange }) => {
  const company = companyId
  const themeMode = useThemeMode()
  const isDark = themeMode === 'dark'

  const cardBg = isDark ? '#111827' : '#ffffff'
  const textColor = isDark ? '#f3f4f6' : '#111827'
  const labelColor = isDark ? '#9ca3af' : '#4b5563'
  const gridColor = isDark ? '#374151' : '#f3f4f6'

  // Filter States
  const [category, setCategory] = useState('')
  const [status, setStatus] = useState('')

  // Dummy categories and metrics for analytics
  const dummyCategories = [
    { value: 'raw-materials', label: 'Raw Materials' },
    { value: 'finished-goods', label: 'Finished Goods' },
    { value: 'packaging', label: 'Packaging Materials' },
    { value: 'spares', label: 'Spares & Consumables' },
    { value: 'services', label: 'Services' },
  ]

  // KPI Metrics calculations based on selection
  const metrics = useMemo(() => {
    let multiplier = 1.0
    if (category === 'raw-materials') multiplier = 0.4
    else if (category === 'finished-goods') multiplier = 0.35
    else if (category === 'packaging') multiplier = 0.15
    else if (category === 'services') multiplier = 0.1

    let activeMultiplier = 0.92
    if (status === 'true') activeMultiplier = 1.0
    else if (status === 'false') activeMultiplier = 0.0

    const total = Math.round(412 * multiplier * (status ? (status === 'true' ? 0.92 : 0.08) : 1))
    const active = Math.round(total * activeMultiplier)
    const stockable = Math.round(total * (category === 'services' ? 0 : 0.85))
    const services = Math.round(total * (category === 'services' ? 1.0 : 0.08))

    return { total, active, stockable, services }
  }, [category, status])

  // Category chart config
  const categoryBarConfig = useMemo(() => {
    let values = [165, 122, 58, 43, 24] // Base values
    if (status === 'true') {
      values = [152, 114, 52, 38, 22]
    } else if (status === 'false') {
      values = [13, 8, 6, 5, 2]
    }

    return {
      series: [{ name: 'Items count', data: values }],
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
            barHeight: '52%',
            borderRadius: 6,
            dataLabels: { position: 'bottom' },
          },
        },
        dataLabels: {
          enabled: true,
          style: {
            colors: ['#ffffff'],
            fontSize: '11px',
            fontFamily: CHART_FONT_FAMILY,
            fontWeight: 600,
          },
          offsetX: 10,
        },
        theme: { mode: isDark ? 'dark' : 'light' },
        colors: ['#6366f1'],
        xaxis: {
          categories: ['Raw Materials', 'Finished Goods', 'Spares', 'Packaging', 'Services'],
          labels: {
            style: { colors: labelColor, fontFamily: CHART_FONT_FAMILY },
          },
        },
        yaxis: {
          labels: {
            style: { colors: labelColor, fontFamily: CHART_FONT_FAMILY, fontWeight: 500 },
          },
        },
        grid: { borderColor: gridColor, strokeDashArray: 5 },
      },
    }
  }, [isDark, labelColor, gridColor, status])

  // Flags status donut chart config
  const flagsDonutConfig = useMemo(() => {
    let series = [224, 76, 45, 67] // Stockable, Consumable, Services, Tools
    if (category === 'raw-materials') series = [140, 15, 0, 10]
    else if (category === 'finished-goods') series = [130, 0, 0, 0]
    else if (category === 'services') series = [0, 0, 45, 0]

    return {
      series,
      options: {
        chart: {
          type: 'donut',
          fontFamily: CHART_FONT_FAMILY,
          background: 'transparent',
        },
        labels: ['Stock Items', 'Consumables', 'Services', 'Tools'],
        colors: ['#10b981', '#f59e0b', '#3b82f6', '#ec4899'],
        theme: { mode: isDark ? 'dark' : 'light' },
        stroke: { show: true, width: 3, colors: [cardBg] },
        legend: {
          position: 'bottom',
          labels: { colors: labelColor, useSeriesColors: false },
          fontFamily: CHART_FONT_FAMILY,
          fontSize: '12px',
        },
        plotOptions: {
          pie: {
            donut: {
              size: '70%',
              labels: {
                show: true,
                value: {
                  show: true,
                  fontSize: '18px',
                  fontFamily: CHART_FONT_FAMILY,
                  fontWeight: 'bold',
                  color: textColor,
                },
                total: {
                  show: true,
                  label: 'Items Type',
                  color: labelColor,
                  fontFamily: CHART_FONT_FAMILY,
                  fontSize: '11px',
                  fontWeight: 600,
                  formatter: (w) => {
                    return w.globals.seriesTotals.reduce((a, b) => a + b, 0)
                  },
                },
              },
            },
          },
        },
      },
    }
  }, [category, isDark, cardBg, labelColor, textColor])

  // Top/Fast-moving items list based on categories
  const actionableItems = useMemo(() => {
    const all = [
      { sku: 'ITM-RM-001', name: 'Aluminium Alloy Profile X-10', category: 'Raw Materials', min_stock: 50.0, current_stock: 12.0, uom: 'kg', status: 'CRITICAL' },
      { sku: 'ITM-RM-008', name: 'High Tensile Steel Bolt M12', category: 'Raw Materials', min_stock: 500.0, current_stock: 45.0, uom: 'pcs', status: 'CRITICAL' },
      { sku: 'ITM-FG-102', name: 'Supercharger Assembly Model S', category: 'Finished Goods', min_stock: 15.0, current_stock: 16.0, uom: 'units', status: 'WARNING' },
      { sku: 'ITM-SP-043', name: 'Hydraulic Seals Kit - Viton', category: 'Spares & Consumables', min_stock: 30.0, current_stock: 2.0, uom: 'kits', status: 'CRITICAL' },
      { sku: 'ITM-PK-019', name: 'Biodegradable Bubble Wrap 1.2m', category: 'Packaging Materials', min_stock: 10.0, current_stock: 15.0, uom: 'rolls', status: 'NORMAL' },
    ]

    if (!category) return all
    return all.filter((item) => item.category.toLowerCase().includes(category.split('-')[0]))
  }, [category])

  return (
    <div className="p-3">

      <style>{`
        .analytics-card-title {
          font-family: 'Outfit', sans-serif;
          letter-spacing: 0.5px;
          font-weight: 700;
        }
        .analytics-kpi-val {
          font-family: 'Outfit', sans-serif;
          font-weight: 800;
          font-size: 28px;
          margin-bottom: 2px;
        }
        .kpi-gradient-purple {
          background: linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%);
        }
        [data-bs-theme="dark"] .kpi-gradient-purple {
          background: linear-gradient(135deg, #1e1b4b 0%, #111827 100%);
        }
        .kpi-gradient-green {
          background: linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%);
        }
        [data-bs-theme="dark"] .kpi-gradient-green {
          background: linear-gradient(135deg, #064e3b 0%, #111827 100%);
        }
        .kpi-gradient-blue {
          background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%);
        }
        [data-bs-theme="dark"] .kpi-gradient-blue {
          background: linear-gradient(135deg, #172554 0%, #111827 100%);
        }
        .kpi-gradient-pink {
          background: linear-gradient(135deg, #fdf2f8 0%, #fce7f3 100%);
        }
        [data-bs-theme="dark"] .kpi-gradient-pink {
          background: linear-gradient(135deg, #4c0519 0%, #111827 100%);
        }
      `}</style>

      {/* Filters */}
      <FilterContainer activeFilterCount={(category ? 1 : 0) + (status ? 1 : 0)}>
        <Row className="g-2 align-items-end">
          <Col xs={12} sm={6} md={4}>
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

          <Col xs={12} sm={6} md={4}>
            <UniversalSearchableDropdown
              className="w-100"
              options={dummyCategories}
              value={category}
              label="Category"
              onChange={(e) => setCategory(e.target.value)}
              placeholder="All Categories"
              showIcon={false}
              disabled={!company}
            />
          </Col>

          <Col xs={12} sm={6} md={4}>
            <UniversalSearchableDropdown
              className="w-100"
              options={[
                { value: 'true', label: 'Active' },
                { value: 'false', label: 'Inactive' },
              ]}
              value={status}
              label="Status"
              onChange={(e) => setStatus(e.target.value)}
              placeholder="All Statuses"
              showIcon={false}
              disabled={!company}
            />
          </Col>
        </Row>
      </FilterContainer>

      {/* KPI Cards */}
      <Row className="g-3 mb-4 mt-1">
        <Col xs={12} sm={6} xl={3}>
          <Card className="border-0 shadow-sm rounded-4 kpi-gradient-purple overflow-hidden">
            <CardBody className="p-4 d-flex align-items-center justify-content-between">
              <div>
                <span className="text-muted fs-12 fw-semibold d-block text-uppercase mb-1">Total Catalogue Items</span>
                <div className="analytics-kpi-val text-dark">{metrics.total}</div>
                <span className="text-success fs-12 fw-medium d-inline-flex align-items-center gap-1">
                  <IconifyIcon icon="solar:arrow-right-up-linear" />
                  <span>+12% vs last month</span>
                </span>
              </div>
              <div className="p-3 rounded-circle bg-white shadow-sm d-flex align-items-center justify-content-center text-primary fs-28" style={{ width: 60, height: 60 }}>
                <IconifyIcon icon="solar:box-broken" />
              </div>
            </CardBody>
          </Card>
        </Col>

        <Col xs={12} sm={6} xl={3}>
          <Card className="border-0 shadow-sm rounded-4 kpi-gradient-green overflow-hidden">
            <CardBody className="p-4 d-flex align-items-center justify-content-between">
              <div>
                <span className="text-muted fs-12 fw-semibold d-block text-uppercase mb-1">Active Items</span>
                <div className="analytics-kpi-val text-dark">{metrics.active}</div>
                <span className="text-muted fs-12 fw-medium">
                  {metrics.total > 0 ? Math.round((metrics.active / metrics.total) * 100) : 0}% Active Ratio
                </span>
              </div>
              <div className="p-3 rounded-circle bg-white shadow-sm d-flex align-items-center justify-content-center text-success fs-28" style={{ width: 60, height: 60 }}>
                <IconifyIcon icon="solar:check-circle-broken" />
              </div>
            </CardBody>
          </Card>
        </Col>

        <Col xs={12} sm={6} xl={3}>
          <Card className="border-0 shadow-sm rounded-4 kpi-gradient-blue overflow-hidden">
            <CardBody className="p-4 d-flex align-items-center justify-content-between">
              <div>
                <span className="text-muted fs-12 fw-semibold d-block text-uppercase mb-1">Stock Items</span>
                <div className="analytics-kpi-val text-dark">{metrics.stockable}</div>
                <span className="text-muted fs-12 fw-medium">Tracked in Warehouses</span>
              </div>
              <div className="p-3 rounded-circle bg-white shadow-sm d-flex align-items-center justify-content-center text-info fs-28" style={{ width: 60, height: 60 }}>
                <IconifyIcon icon="solar:archive-broken" />
              </div>
            </CardBody>
          </Card>
        </Col>

        <Col xs={12} sm={6} xl={3}>
          <Card className="border-0 shadow-sm rounded-4 kpi-gradient-pink overflow-hidden">
            <CardBody className="p-4 d-flex align-items-center justify-content-between">
              <div>
                <span className="text-muted fs-12 fw-semibold d-block text-uppercase mb-1">Service Items</span>
                <div className="analytics-kpi-val text-dark">{metrics.services}</div>
                <span className="text-muted fs-12 fw-medium">Non-physical items</span>
              </div>
              <div className="p-3 rounded-circle bg-white shadow-sm d-flex align-items-center justify-content-center text-danger fs-28" style={{ width: 60, height: 60 }}>
                <IconifyIcon icon="solar:settings-minimalistic-broken" />
              </div>
            </CardBody>
          </Card>
        </Col>
      </Row>

      {/* Charts Section */}
      <Row className="g-3 mb-4">
        <Col xs={12} lg={7}>
          <Card className="border-light-subtle rounded-4 h-100">
            <CardBody className="p-4">
              <h6 className="analytics-card-title text-dark mb-3">Items Count by Category</h6>
              {categoryBarConfig && (
                <div style={{ minHeight: 310 }}>
                  <ReactApexChart
                    options={categoryBarConfig.options}
                    series={categoryBarConfig.series}
                    type="bar"
                    height={300}
                  />
                </div>
              )}
            </CardBody>
          </Card>
        </Col>

        <Col xs={12} lg={5}>
          <Card className="border-light-subtle rounded-4 h-100">
            <CardBody className="p-4">
              <h6 className="analytics-card-title text-dark mb-3">Items Classification</h6>
              {flagsDonutConfig && (
                <div style={{ minHeight: 310 }} className="d-flex align-items-center justify-content-center">
                  <ReactApexChart
                    options={flagsDonutConfig.options}
                    series={flagsDonutConfig.series}
                    type="donut"
                    height={300}
                  />
                </div>
              )}
            </CardBody>
          </Card>
        </Col>
      </Row>

      {/* Critical Stock Alert List */}
      <Row>
        <Col xs={12}>
          <Card className="border-light-subtle rounded-4">
            <CardBody className="p-4">
              <div className="d-flex align-items-center justify-content-between mb-3">
                <h6 className="analytics-card-title text-dark mb-0">Critical Stock / Reorder Point Alerts</h6>
                <Badge bg="soft-danger" className="text-danger rounded-pill px-2 py-1 fs-12 fw-semibold">
                  Requires Attention
                </Badge>
              </div>
              <div className="table-responsive">
                <Table hover className="align-middle mb-0">
                  <thead className="table-light fs-13 text-muted">
                    <tr>
                      <th scope="col" style={{ width: '120px' }}>SKU</th>
                      <th scope="col">Item Name</th>
                      <th scope="col">Category</th>
                      <th scope="col" className="text-end">Min Stock</th>
                      <th scope="col" className="text-end">Current Stock</th>
                      <th scope="col" className="text-center" style={{ width: '120px' }}>Alert Status</th>
                    </tr>
                  </thead>
                  <tbody className="fs-13 text-dark">
                    {actionableItems.map((item, idx) => (
                      <tr key={idx} className="border-bottom border-light-subtle">
                        <td className="font-monospace fw-semibold text-primary">{item.sku}</td>
                        <td className="fw-medium">{item.name}</td>
                        <td>{item.category}</td>
                        <td className="text-end font-monospace">{item.min_stock.toFixed(3)} {item.uom}</td>
                        <td className="text-end font-monospace fw-semibold text-dark">{item.current_stock.toFixed(3)} {item.uom}</td>
                        <td className="text-center">
                          <Badge
                            bg={
                              item.status === 'CRITICAL' ? 'soft-danger text-danger' :
                              item.status === 'WARNING' ? 'soft-warning text-warning' : 'soft-success text-success'
                            }
                            className="font-monospace"
                          >
                            {item.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            </CardBody>
          </Card>
        </Col>
      </Row>
    </div>
  )
}

export default ItemAnalyticsTab
