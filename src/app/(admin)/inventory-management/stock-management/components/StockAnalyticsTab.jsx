'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { Row, Col, Card, CardBody, Badge, Table, Form, Alert, Nav, Tab } from 'react-bootstrap';
import {
  AppButton as Button,
  GlobalDropdown,
  IconifyIcon,
  SmartTableSection,
  UniversalDatePicker,
  showToast,
  useCompanySolver,
} from '@/core';
import { formatNumber } from '@/utils/numberFormatter';
import { stockAnalyticsApi, stockManagementApi } from '../utils/stock-managementApi';
import FilterContainer from '@/components/ui/FilterContainer';
import { useStockAnalyticsTableConfig } from '../hooks/useStockAnalyticsTableConfig';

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

const StockAnalyticsTab = ({
  companyId: propCompanyId,
  showAlert: propShowAlert,
  onInvestigate: propOnInvestigate,
} = {}) => {
  const router = useRouter();
  const showAlert = useCallback(
    (msg, variant = 'danger') => {
      if (typeof propShowAlert === 'function') {
        propShowAlert(msg, variant);
      } else {
        showToast(msg, variant);
      }
    },
    [propShowAlert]
  );

  const { companyId: solvedCompanyId, handleCompanyChange } = useCompanySolver(
    stockAnalyticsApi.getUtils,
    {
      companyId: propCompanyId,
      autoSelectFirst: true,
      syncUrl: true,
      urlKey: 'company_id',
    }
  );
  const company = solvedCompanyId;

  const onInvestigate = useCallback(() => {
    if (typeof propOnInvestigate === 'function') {
      propOnInvestigate();
      return;
    }
    const qs = new URLSearchParams({ tab: 'ledger', page: '1' });
    if (company) qs.set('company_id', company);
    router.push(`/inventory-management/stock-management?${qs.toString()}`);
  }, [propOnInvestigate, company, router]);

  const [warehouseLabel, setWarehouseLabel] = useState('');
  const [statusLabel, setStatusLabel] = useState('');
  const themeMode = useThemeMode()
  const isDark = themeMode === 'dark'

  const { warehouseValuationColumns, itemValuationColumns, itemAgingColumns, abcClassificationColumns } = useStockAnalyticsTableConfig()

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
  const [valuationPage, setValuationPage] = useState(1)
  const [valuationPageSize, setValuationPageSize] = useState(10)
  const [valuationSearchText, setValuationSearchText] = useState('')
  const [valuationSearch, setValuationSearch] = useState('')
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

  // Dropdown options are resolved via GlobalDropdown + TanStack Query.

  useEffect(() => {
    const timer = setTimeout(() => {
      setValuationPage(1)
      setValuationSearch(valuationSearchText.trim())
    }, 450)

    return () => clearTimeout(timer)
  }, [valuationSearchText])

  const formatAmount = useCallback((value) => {
    return formatNumber(Number(value || 0), { minimumFractionDigits: 3, maximumFractionDigits: 3 })
  }, [])

  const formatCompact = useCallback((value) => {
    return new Intl.NumberFormat('en-US', {
      notation: 'compact',
      compactDisplay: 'short',
      maximumFractionDigits: 1,
    }).format(Number(value || 0))
  }, [])

  const bucketMeta = useMemo(() => ({
    '0-30': {
      label: '0 - 30 Days',
      color: '#10b981',
      icon: 'solar:calendar-date-broken',
      bgClass: 'kpi-gradient-2',
      badgeBg: 'success',
      iconBg: isDark ? 'rgba(16, 185, 129, 0.15)' : 'rgba(16, 185, 129, 0.08)',
      iconColor: '#10b981'
    },
    '31-60': {
      label: '31 - 60 Days',
      color: '#3b82f6',
      icon: 'solar:clock-circle-broken',
      bgClass: 'kpi-gradient-3-success',
      badgeBg: 'primary',
      iconBg: isDark ? 'rgba(59, 130, 246, 0.15)' : 'rgba(59, 130, 246, 0.08)',
      iconColor: '#3b82f6'
    },
    '61-90': {
      label: '61 - 90 Days',
      color: '#f59e0b',
      icon: 'solar:alarm-broken',
      bgClass: 'kpi-gradient-warning',
      badgeBg: 'warning',
      iconBg: isDark ? 'rgba(245, 158, 11, 0.15)' : 'rgba(245, 158, 11, 0.08)',
      iconColor: '#f59e0b'
    },
    '90+': {
      label: '90+ Days',
      color: '#ef4444',
      icon: 'solar:danger-circle-broken',
      bgClass: 'kpi-gradient-3-danger',
      badgeBg: 'danger',
      iconBg: isDark ? 'rgba(239, 68, 68, 0.15)' : 'rgba(239, 68, 68, 0.08)',
      iconColor: '#ef4444'
    }
  }), [isDark])

  useEffect(() => {
    setValuationPage(1);
    setValuationSearchText('');
    setValuationSearch('');
  }, [company]);

  const fetchValuation = useCallback(async () => {
    if (!company) return
    setLoading(true)
    try {
      const res = await stockManagementApi.fetchValuation(company, valuationPageSize, valuationPage, {
        warehouse,
        stock_status: stockStatus,
        has_stock: hasStock,
        search: valuationSearch,
      })
      setValuationData(res)
    } catch (err) {
      showAlert(err.message || 'Failed to fetch valuation analytics.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [company, warehouse, stockStatus, hasStock, valuationPage, valuationPageSize, valuationSearch, showAlert])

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
      stockManagementApi.fetchGLRecon(company).then(setGlReconData).catch(() => { })
    }
  }, [company])

  const handleResetFilters = () => {
    setWarehouse('')
    setStockStatus('')
    setHasStock('true')
    setValuationPage(1)
    setValuationSearchText('')
    setValuationSearch('')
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

  const hasStockOptions = [{ value: 'true', label: 'In Stock Only' }]

  const appliedFilters = useMemo(() => {
    const applied = []
    if (warehouse) {
      applied.push({
        key: 'warehouse',
        label: 'Warehouse',
        value: warehouseLabel || warehouse,
      });
    }
    if (subTab === 'valuation') {
      if (stockStatus) {
        applied.push({
          key: 'stock_status',
          label: 'Stock Status',
          value: statusLabel || stockStatus,
        });
      }
      if (hasStock === 'true') {
        applied.push({
          key: 'has_stock',
          label: 'In Stock Only',
          value: hasStockOptions.find((o) => o.value === hasStock)?.label ?? hasStock,
        });
      }
    }
    if (subTab === 'abc') {
      if (dateFrom) applied.push({ key: 'date_from', label: 'Date From', value: dateFrom });
      if (dateTo) applied.push({ key: 'date_to', label: 'Date To', value: dateTo });
    }
    return applied;
  }, [warehouse, stockStatus, hasStock, dateFrom, dateTo, subTab, warehouseLabel, statusLabel]);

  const handleRemoveFilter = (key) => {
    if (key === 'warehouse') setWarehouse('')
    if (key === 'stock_status') setStockStatus('')
    if (key === 'has_stock') setHasStock('')
    if (key === 'date_from') setDateFrom('')
    if (key === 'date_to') setDateTo('')
  }

  // Valuation Status Donut Options
  const valuationStatusDonutConfig = useMemo(() => {
    if (!valuationData || !valuationData.by_status || valuationData.by_status.length === 0) return null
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
    if (!valuationData || !valuationData.by_category || valuationData.by_category.length === 0) return null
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
        dataLabels: {
          enabled: true,
          formatter: (val) => formatCompact(val),
          textAnchor: 'start',
          style: {
            colors: ['#ffffff'],
            fontSize: '11px',
            fontFamily: CHART_FONT_FAMILY,
            fontWeight: 600,
          },
          offsetX: 10,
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
            formatter: (val) => formatCompact(val),
          },
        },
        // `axisBorder` is spelled out because ApexCharts reads
        // `yaxis[0].axisBorder.width.toString()` unconditionally for horizontal
        // bars. It normally comes from the defaults, but an in-place
        // updateOptions() replaces this object wholesale — leaving `width`
        // undefined and throwing "Cannot read properties of undefined".
        yaxis: {
          axisBorder: { show: false, color: '#e0e0e0', width: 1, offsetX: 0, offsetY: 0 },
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
  }, [valuationData, isDark, labelColor, gridColor, formatAmount, formatCompact])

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
          formatter: (val) => formatCompact(val),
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
            formatter: (val) => formatCompact(val),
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
  }, [agingData, isDark, labelColor, gridColor, textColor, formatAmount, formatCompact])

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
              formatter: (val) => formatCompact(val),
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
  }, [abcData, isDark, labelColor, gridColor, formatAmount, formatCompact])

  const valuationItems = useMemo(() => {
    if (Array.isArray(valuationData?.items)) return valuationData.items
    if (Array.isArray(valuationData?.items?.results)) return valuationData.items.results
    if (Array.isArray(valuationData?.results)) return valuationData.results
    return []
  }, [valuationData])

  const valuationPagination = useMemo(() => {
    const itemPage = valuationData?.items && !Array.isArray(valuationData.items)
      ? valuationData.items
      : valuationData
    const meta = itemPage?.pagination || itemPage || {}
    const currentPage = meta.current_page ?? meta.page ?? valuationPage
    const totalPage = meta.total_pages ?? meta.num_pages ?? 1

    return {
      currentPage,
      totalPage,
      previousPage: meta.previous ?? (meta.has_previous ? currentPage - 1 : null),
      nextPage: meta.next ?? (meta.has_next ? currentPage + 1 : null),
      totalRecords: meta.count ?? meta.total_count ?? valuationItems.length,
    }
  }, [valuationData, valuationItems.length, valuationPage])

  return (
    <div className="px-3 pt-2 pb-3">
      {/* Import Google Font for Ultra Premium Analytics Feel */}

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
        .kpi-gradient-warning {
          background: linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%);
        }
        [data-bs-theme="dark"] .kpi-gradient-warning {
          background: linear-gradient(135deg, #78350f 0%, #111827 100%);
        }
      `}</style>

      {/* GL Recon Alert Banner */}
      {glReconData && !glReconData.reconciled && (
        <Alert variant="danger" className="d-flex align-items-center justify-content-between p-3 mb-3 border-0 shadow-sm rounded-4">
          <div className="d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:danger-broken" className="fs-24 text-danger animate-pulse" />
            <div>
              <strong className="fs-15 analytics-card-title">GL Reconciliation Mismatch!</strong>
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
            <strong className="fs-15 analytics-card-title">GL Reconciled</strong>
            <div className="fs-12 text-muted mt-1">
              Inventory subledger total matches GL inventory accounts. ({glReconData.inventory_account_count} accounts checked).
            </div>
          </div>
        </Alert>
      )}

      {/* Filters */}
      <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
        <Row className="g-2 align-items-end">
          <Col xs={12} sm={6} md={3} className="d-flex">
            <GlobalDropdown
              className="w-100"
              type="company"
              utilsApi={stockAnalyticsApi.getUtils}
              value={company}
              onChange={(e) => {
                setWarehouse('');
                setWarehouseLabel('');
                handleCompanyChange(e.target.value);
              }}
              label="Company"
              placeholder="Select Company…"
            />
          </Col>

          <Col xs={12} sm={6} md={3}>
            <GlobalDropdown
              className="w-100"
              type="erp_inv_stock_warehouse"
              utilsApi={stockAnalyticsApi.getUtils}
              companyId={company}
              value={warehouse}
              label="Warehouse"
              onChange={(e) => {
                setValuationPage(1);
                setWarehouse(e.target.value);
                if (!e.target.value) setWarehouseLabel('');
              }}
              onOptionResolved={(opt) => setWarehouseLabel(opt?.label || '')}
              placeholder="All Warehouses"
              disabled={!company}
            />
          </Col>

          {subTab === 'valuation' && (
            <>
              <Col xs={12} sm={6} md={2}>
                <GlobalDropdown
                  className="w-100"
                  type="erp_inv_stock_status"
                  utilsApi={stockAnalyticsApi.getUtils}
                  companyId={company}
                  value={stockStatus}
                  label="Stock Status"
                  onChange={(e) => {
                    setValuationPage(1);
                    setStockStatus(e.target.value);
                    if (!e.target.value) setStatusLabel('');
                  }}
                  onOptionResolved={(opt) => setStatusLabel(opt?.label || '')}
                  placeholder="All Statuses"
                  disabled={!company}
                />
              </Col>
              <Col xs={12} sm={6} md={2} className="pb-2">
                <Form.Check
                  type="switch"
                  id="has-stock-analytics-switch"
                  label="In Stock Only"
                  checked={hasStock === 'true'}
                  onChange={(e) => {
                    setValuationPage(1)
                    setHasStock(e.target.checked ? 'true' : '')
                  }}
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
                  <Form.Label>Date From</Form.Label>
                  <UniversalDatePicker
                    type="date"
                    className="form-control-sm rounded"
                    style={{ height: 42 }}
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    disabled={!company}
                  />
                </Form.Group>
              </Col>
              <Col xs={12} sm={6} md={2}>
                <Form.Group className="w-100">
                  <Form.Label>Date To</Form.Label>
                  <UniversalDatePicker
                    type="date"
                    className="form-control-sm rounded"
                    style={{ height: 42 }}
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
                        <h5 className="card-title fw-bold mb-4 analytics-card-title">Stock Valuation by Status</h5>
                        {valuationStatusDonutConfig && valuationData.by_status?.length > 0 ? (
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
                        <h5 className="card-title fw-bold mb-4 analytics-card-title">Stock Valuation by Category</h5>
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
                    <SmartTableSection
                      title="Stock Valuation by Warehouse"
                      data={valuationData.by_warehouse || []}
                      columns={warehouseValuationColumns}
                      tableLoading={loading}
                      company={company}
                      showSerial={false}
                      bordered={true}
                      emptyText="No warehouse data."
                      selectCompanyText="Select a company to load warehouse valuation."
                    />
                  </Col>
                </Row>

                {/* Item-level Valuation Table */}
                <SmartTableSection
                  title="Detailed Item-Level Valuation Breakdown"
                  data={valuationItems}
                  columns={itemValuationColumns}
                  tableLoading={loading}
                  company={company}
                  searchPlaceholder="Search by Item name, Item SKU"
                  searchText={valuationSearchText}
                  onSearchChange={setValuationSearchText}
                  pagination={valuationPagination}
                  pageSize={valuationPageSize}
                  onPageChange={setValuationPage}
                  onPageSizeChange={(size) => {
                    setValuationPageSize(size)
                    setValuationPage(1)
                  }}
                  showSerial={true}
                  bordered={true}
                  emptyText="No items match the active filters."
                  selectCompanyText="Select a company to load item-level valuation."
                />
              </>
            ) : (
              <div className="text-center py-5 text-muted">Select a company to view stock valuation analytics.</div>
            )}
          </Tab.Pane>

          {/* Aging Tab */}
          <Tab.Pane eventKey="aging">
            {loading && !agingData ? (
              <div className="text-center py-5 text-muted">Loading Aging Data...</div>
            ) : agingData ? (
              <>
                <h5 className="fw-bold mb-4 analytics-card-title">Inventory Aging Analysis</h5>
                <Row className="g-4 mb-4">
                  <Col lg={8}>
                    <Card className="border shadow-none rounded-4 h-100" style={{ background: cardBg, borderColor }}>
                      <CardBody className="p-4">
                        <h5 className="card-title fw-bold mb-4 analytics-card-title">Value Distribution by Age</h5>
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
                    <Row className="g-3">
                      {Object.entries(agingData.buckets || {}).map(([bucketName, value]) => {
                        const meta = bucketMeta[bucketName] || {
                          label: `${bucketName} Days`,
                          icon: 'solar:info-circle-broken',
                          bgClass: 'bg-light',
                          iconBg: 'rgba(0,0,0,0.05)',
                          iconColor: '#6c757d'
                        }
                        return (
                          <Col key={bucketName} xs={12}>
                            <Card className={`border shadow-none rounded-4 ${meta.bgClass}`} style={{ borderColor }}>
                              <CardBody className="p-3 d-flex align-items-center justify-content-between">
                                <div className="text-start">
                                  <span className="text-muted fs-11 uppercase fw-bold tracking-wider">{meta.label}</span>
                                  <h3 className="mb-0 mt-1 fw-extrabold font-monospace" style={{ fontSize: '20px', fontFamily: 'Outfit, sans-serif' }}>
                                    {formatAmount(value)}
                                  </h3>
                                </div>
                                <div className="p-2.5 rounded-4 d-flex align-items-center justify-content-center" style={{ width: '44px', height: '44px', backgroundColor: meta.iconBg }}>
                                  <IconifyIcon icon={meta.icon} className="fs-22" style={{ color: meta.iconColor }} />
                                </div>
                              </CardBody>
                            </Card>
                          </Col>
                        )
                      })}
                    </Row>
                  </Col>
                </Row>

                {/* Item-level Aging Table */}
                <SmartTableSection
                  title="Detailed Item-Level Aging Records"
                  data={agingData.items || []}
                  columns={itemAgingColumns}
                  tableLoading={loading}
                  company={company}
                  showSerial={true}
                  bordered={true}
                  emptyText="No aged inventory records found."
                  selectCompanyText="Select a company to load aging details."
                />
              </>
            ) : (
              <div className="text-center py-5 text-muted">Select a company to view stock aging analytics.</div>
            )}
          </Tab.Pane>

          {/* ABC Classification Tab */}
          <Tab.Pane eventKey="abc">
            {loading && !abcData ? (
              <div className="text-center py-5 text-muted">Generating ABC Classification...</div>
            ) : abcData ? (
              <>
                <Row className="g-4 mb-4">
                  <Col md={4}>
                    <Card className="border shadow-none rounded-4 bg-soft-danger" style={{ borderColor }}>
                      <CardBody className="p-4">
                        <div className="d-flex align-items-center justify-content-between mb-2">
                          <span className="badge bg-danger px-2.5 py-1.5 rounded-pill fs-11">Class A (Top 70% Value)</span>
                          <IconifyIcon icon="solar:fire-bold" className="fs-24 text-danger" />
                        </div>
                        <h2 className="fw-extrabold mb-1 font-monospace" style={{ fontFamily: 'Outfit, sans-serif' }}>
                          {formatAmount(abcData.summary?.A?.total_value)}
                        </h2>
                        <span className="text-muted fs-12">{abcData.summary?.A?.item_count || 0} Critical High-Value Items</span>
                      </CardBody>
                    </Card>
                  </Col>
                  <Col md={4}>
                    <Card className="border shadow-none rounded-4 bg-soft-warning" style={{ borderColor }}>
                      <CardBody className="p-4">
                        <div className="d-flex align-items-center justify-content-between mb-2">
                          <span className="badge bg-warning text-dark px-2.5 py-1.5 rounded-pill fs-11">Class B (Next 20% Value)</span>
                          <IconifyIcon icon="solar:chart-2-bold" className="fs-24 text-warning" />
                        </div>
                        <h2 className="fw-extrabold mb-1 font-monospace" style={{ fontFamily: 'Outfit, sans-serif' }}>
                          {formatAmount(abcData.summary?.B?.total_value)}
                        </h2>
                        <span className="text-muted fs-12">{abcData.summary?.B?.item_count || 0} Moderate Value Items</span>
                      </CardBody>
                    </Card>
                  </Col>
                  <Col md={4}>
                    <Card className="border shadow-none rounded-4 bg-soft-success" style={{ borderColor }}>
                      <CardBody className="p-4">
                        <div className="d-flex align-items-center justify-content-between mb-2">
                          <span className="badge bg-success px-2.5 py-1.5 rounded-pill fs-11">Class C (Last 10% Value)</span>
                          <IconifyIcon icon="solar:tag-horizontal-bold" className="fs-24 text-success" />
                        </div>
                        <h2 className="fw-extrabold mb-1 font-monospace" style={{ fontFamily: 'Outfit, sans-serif' }}>
                          {formatAmount(abcData.summary?.C?.total_value)}
                        </h2>
                        <span className="text-muted fs-12">{abcData.summary?.C?.item_count || 0} Low-Value Bulk Items</span>
                      </CardBody>
                    </Card>
                  </Col>
                </Row>

                <Row className="mb-4">
                  <Col md={12}>
                    <Card className="border shadow-none rounded-4" style={{ background: cardBg, borderColor }}>
                      <CardBody className="p-4">
                        <h5 className="card-title fw-bold mb-4 analytics-card-title">Consumption Analysis & Pareto Distribution</h5>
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
                <SmartTableSection
                  title="Inventory ABC Classification List"
                  data={abcData.items || []}
                  columns={abcClassificationColumns}
                  tableLoading={loading}
                  company={company}
                  showSerial={true}
                  bordered={true}
                  emptyText="No inventory consumption logs."
                  selectCompanyText="Select a company to run ABC classification."
                />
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
                {/* Visual Reconciliation Bridge centerpiece */}
                <Card className="border shadow-none rounded-4 mb-4" style={{ background: cardBg, borderColor }}>
                  <CardBody className="p-4">
                    <h5 className="fw-bold mb-4 analytics-card-title">Valuation Reconciliation Bridge</h5>

                    <div className="d-flex flex-column flex-md-row align-items-stretch justify-content-between gap-4 py-2">
                      {/* Left Node: Subledger */}
                      <div className="d-flex flex-column justify-content-center p-3 rounded-4 border text-center flex-fill position-relative"
                        style={{
                          background: isDark ? 'rgba(79, 70, 229, 0.05)' : 'rgba(79, 70, 229, 0.03)',
                          borderColor: isDark ? 'rgba(79, 70, 229, 0.3)' : 'rgba(79, 70, 229, 0.15)',
                          minWidth: '220px'
                        }}>
                        <div className="d-flex align-items-center justify-content-center gap-2 mb-2">
                          <div className="bg-soft-primary p-2 rounded-3 text-primary">
                            <IconifyIcon icon="solar:box-bold" className="fs-20" />
                          </div>
                          <span className="fw-bold fs-12 uppercase tracking-wider">Stock Subledger</span>
                        </div>
                        <h4 className="mb-0 fw-extrabold text-primary font-monospace" style={{ fontFamily: 'Outfit, sans-serif' }}>
                          {formatAmount(glReconData.subledger_value)}
                        </h4>
                        <span className="text-secondary fw-medium fs-11 mt-1">Physical & System Stock Balance</span>
                      </div>

                      {/* Middle Node: Connector */}
                      <div className="d-flex flex-column align-items-center justify-content-center flex-fill px-2 py-2" style={{ minWidth: '200px' }}>
                        <Badge bg={glReconData.reconciled ? 'success' : 'danger'} className="fw-bold px-3 py-1.5 fs-11 mb-2">
                          {glReconData.reconciled ? 'FULLY RECONCILED' : 'OUT OF BALANCE'}
                        </Badge>

                        <div className="w-100 d-flex align-items-center justify-content-center position-relative my-2">
                          {/* Flow line */}
                          <div style={{
                            height: '2px',
                            width: '80%',
                            borderTop: glReconData.reconciled ? '2px solid #10b981' : '2px dashed #ef4444',
                          }} />
                          {/* Connection icon in center */}
                          <div className="position-absolute bg-white px-2" style={{
                            top: '50%',
                            left: '50%',
                            transform: 'translate(-50%, -50%)',
                            background: cardBg
                          }}>
                            <div className={`rounded-circle p-2 border d-flex align-items-center justify-content-center ${glReconData.reconciled ? 'border-success text-success bg-soft-success' : 'border-danger text-danger bg-soft-danger animate-pulse'}`}>
                              <IconifyIcon icon={glReconData.reconciled ? "solar:check-circle-bold" : "solar:danger-bold"} className="fs-18" />
                            </div>
                          </div>
                        </div>

                        {Number(glReconData.difference) !== 0 && (
                          <div className="text-center mt-2">
                            <span className="text-secondary fw-semibold fs-11">Reconciliation Gap</span>
                            <div className="font-monospace fw-bold text-danger fs-13">
                              {formatAmount(glReconData.difference)}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Right Node: General Ledger */}
                      <div className="d-flex flex-column justify-content-center p-3 rounded-4 border text-center flex-fill position-relative"
                        style={{
                          background: isDark ? 'rgba(16, 185, 129, 0.05)' : 'rgba(16, 185, 129, 0.03)',
                          borderColor: isDark ? 'rgba(16, 185, 129, 0.3)' : 'rgba(16, 185, 129, 0.15)',
                          minWidth: '220px'
                        }}>
                        <div className="d-flex align-items-center justify-content-center gap-2 mb-2">
                          <div className="bg-soft-success p-2 rounded-3 text-success">
                            <IconifyIcon icon="solar:wallet-bold" className="fs-20" />
                          </div>
                          <span className="fw-bold fs-12 uppercase tracking-wider">General Ledger</span>
                        </div>
                        <h4 className="mb-0 fw-extrabold text-success font-monospace" style={{ fontFamily: 'Outfit, sans-serif' }}>
                          {formatAmount(glReconData.gl_inventory_value)}
                        </h4>
                        <span className="text-secondary fw-medium fs-11 mt-1">Inventory Accounts Balance</span>
                      </div>
                    </div>

                    {/* Comparative Balance Scale Bar */}
                    <div className="mt-4 pt-3 border-top">
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <span className="text-secondary fw-bold fs-11 uppercase">Valuation Weight Ratio</span>
                        <span className="text-secondary fw-semibold fs-11">Subledger vs GL Account Balance</span>
                      </div>
                      {(() => {
                        const total = Number(glReconData.subledger_value || 0) + Number(glReconData.gl_inventory_value || 0)
                        const subledgerPct = total > 0 ? (Number(glReconData.subledger_value || 0) / total) * 100 : 50
                        const glPct = total > 0 ? (Number(glReconData.gl_inventory_value || 0) / total) * 100 : 50
                        return (
                          <div className="progress rounded-pill overflow-hidden" style={{ height: '8px', background: isDark ? '#374151' : '#f3f4f6' }}>
                            <div className="progress-bar bg-primary" role="progressbar" style={{ width: `${subledgerPct}%` }} />
                            <div className="progress-bar bg-success" role="progressbar" style={{ width: `${glPct}%` }} />
                          </div>
                        )
                      })()}
                      <div className="d-flex justify-content-between mt-1 fs-11 text-secondary fw-semibold">
                        <span>Subledger: {(() => {
                          const total = Number(glReconData.subledger_value || 0) + Number(glReconData.gl_inventory_value || 0)
                          return total > 0 ? ((Number(glReconData.subledger_value || 0) / total) * 100).toFixed(1) : '50.0'
                        })()}%</span>
                        <span>GL: {(() => {
                          const total = Number(glReconData.subledger_value || 0) + Number(glReconData.gl_inventory_value || 0)
                          return total > 0 ? ((Number(glReconData.gl_inventory_value || 0) / total) * 100).toFixed(1) : '50.0'
                        })()}%</span>
                      </div>
                    </div>
                  </CardBody>
                </Card>

                {/* Audit status and discrepancy details */}
                <Row className="g-4">
                  <Col lg={7}>
                    <Card className="border shadow-none rounded-4 h-100" style={{ background: cardBg, borderColor }}>
                      <CardBody className="p-4 d-flex flex-column justify-content-between">
                        <div>
                          <h5 className="fw-bold mb-4 analytics-card-title">General Ledger Audit Profile</h5>
                          <div className="d-flex flex-column gap-3">
                            <div className="d-flex justify-content-between align-items-center py-2.5 border-bottom">
                              <span className="text-muted fs-13">Reconciliation Status</span>
                              <Badge bg={glReconData.reconciled ? 'success' : 'danger'} className="fw-bold px-3 py-1.5 fs-11">
                                {glReconData.reconciled ? 'FULLY RECONCILED' : 'OUT OF BALANCE'}
                              </Badge>
                            </div>
                            <div className="d-flex justify-content-between align-items-center py-2.5 border-bottom">
                              <span className="text-muted fs-13">GL Code Accounts Audited</span>
                              <span className="fw-bold font-monospace fs-13">{glReconData.inventory_account_count} Accounts</span>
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
                            <h5 className="fw-bold mb-0 analytics-card-title">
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
                                <IconifyIcon icon="solar:danger-triangle-broken" className="text-danger flex-shrink-0 fs-16" />
                                <span>Check for unposted Journal Vouchers.</span>
                              </div>
                              <div className="d-flex align-items-center gap-2 mb-2">
                                <IconifyIcon icon="solar:danger-triangle-broken" className="text-danger flex-shrink-0 fs-16" />
                                <span>Inspect manual journals direct to stock GL codes.</span>
                              </div>
                              <div className="d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:danger-triangle-broken" className="text-danger flex-shrink-0 fs-16" />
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
