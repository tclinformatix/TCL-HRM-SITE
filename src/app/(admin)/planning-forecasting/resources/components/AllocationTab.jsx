'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import { Card, CardBody, CardHeader, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import ChartPanel from '@/components/planning/ChartPanel'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import useModuleUtils from '@/hooks/useModuleUtils'
import useModulePermissions from '@/hooks/useModulePermissions'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import { useChartTheme } from '@/components/dashboard/dashboardHelpers'
import { capacityApi } from '../utils/resourceApi'
import AllocationFilters from './AllocationFilters'
import ConflictRegisterCard from './ConflictRegisterCard'

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false })

const isoOffset = (days) => {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}

/** Allocation heatmap (resource × day utilisation %) + the resource conflict register. */
const AllocationTab = ({ companyId: propCompanyId, projectCode, can }) => {
  const [resolvedCompanyId, setResolvedCompanyId] = useState('')
  const activeCompanyId = propCompanyId || resolvedCompanyId
  const firstDep = activeCompanyId || projectCode || 'all'

  const { can: moduleCan } = useModulePermissions('resource-planning')
  const activeCan = useMemo(() => ({ ...moduleCan, ...can }), [moduleCan, can])

  const [from, setFrom] = useState(isoOffset(0))
  const [to, setTo] = useState(isoOffset(13))
  const [heatmap, setHeatmap] = useState(null)
  const [loading, setLoading] = useState(false)
  const [conflicts, setConflicts] = useState([])
  const [confLoading, setConfLoading] = useState(false)

  // 1. Dynamic Scope & Ref state
  const [scope, setScope] = useState('company')
  const [refVal, setRefVal] = useState('')

  // Auto-select 'company' if scope becomes falsy
  useEffect(() => {
    if (!scope) {
      setScope('company')
    }
  }, [scope])

  // 3. Fetch capacity utils
  const {
    initLoading: utilsLoading,
    resource_severity = {},
    scope_type = {},
    resource_conflict_type = {},
    resource_conflict_status = {},
    resources = [],
    departments = [],
    team = [],
    company_id: apiCompanyId,
  } = useModuleUtils(
    capacityApi.utils,
    {
      resource_severity: { default: {}, deps: [firstDep] },
      scope_type: { default: {}, deps: [firstDep] },
      resource_conflict_type: { default: {}, deps: [firstDep] },
      resource_conflict_status: { default: {}, deps: [firstDep] },
      resources: { default: [], deps: [firstDep, scope], keepIf: scope !== 'resource' },
      departments: { default: [], deps: [firstDep, scope], keepIf: scope !== 'department' },
      team: { default: [], deps: [firstDep, scope], keepIf: scope !== 'team' },
      company_id: { default: null, deps: [firstDep] },
    },
    {
      companyId: activeCompanyId || 'all',
      setSelectedCompany: () => {},
      urlKey: 'company_id',
    }
  )

  useEffect(() => {
    if (apiCompanyId) {
      setResolvedCompanyId(apiCompanyId)
    }
  }, [apiCompanyId])

  const severityOptions = useOpt(resource_severity)
  const scopeOptions = useOpt(scope_type)
  const typeOptions = useOpt(resource_conflict_type)
  const statusOptions = useOpt(resource_conflict_status)

  const resourceOptions = useOpt(resources, 'id', (r) => r.code ? `${r.name} (${r.code})` : r.name)

  const filteredDepartments = useMemo(() => {
    return (departments || []).filter(
      (d) => d.employee_department_id && d.employee_department_id !== 'None'
    )
  }, [departments])

  const departmentOptions = useOpt(filteredDepartments, 'employee_department_id', 'employee_department_name')

  const teamOptions = useOpt(team, 'id', (t) => t.code ? `${t.name} (${t.code})` : t.name)

  const isRefEnabled = scope === 'resource' || scope === 'department' || scope === 'team'
  const refOptions = useMemo(() => {
    if (scope === 'resource') return resourceOptions
    if (scope === 'department') return departmentOptions
    if (scope === 'team') return teamOptions
    return []
  }, [scope, resourceOptions, departmentOptions, teamOptions])

  const refLabel = useMemo(() => {
    if (!scope) return 'Ref'
    const match = scopeOptions.find((o) => o.value === scope)
    return `${match ? match.label : scope} Ref`
  }, [scope, scopeOptions])

  // Clear refVal when scope changes
  useEffect(() => {
    setRefVal('')
  }, [scope])

  // 5. Load Heatmap data
  const loadHeatmap = useCallback(async () => {
    if (!activeCompanyId) return
    // If scope is resource or department or team, wait until a ref is selected
    if ((scope === 'resource' || scope === 'department' || scope === 'team') && !refVal) {
      setHeatmap(null)
      return
    }
    setLoading(true)
    try {
      const data = await capacityApi.heatmap(activeCompanyId, {
        from,
        to,
        scope: scope || undefined,
        ref: refVal || undefined,
      })
      setHeatmap(data?.data || data)
    }
    catch (err) {
      showToast(err.message || 'Failed to load heatmap.', 'danger')
      setHeatmap(null)
    } finally {
      setLoading(false)
    }
  }, [activeCompanyId, from, to, scope, refVal])

  // 6. Load Conflicts data
  const loadConflicts = useCallback(async () => {
    if (!activeCompanyId) return
    setConfLoading(true)
    try {
      const data = await capacityApi.conflicts(activeCompanyId)
      setConflicts(data?.results || data?.data || data || [])
    }
    catch (err) {
      showToast(err.message || 'Failed to load conflicts.', 'danger')
    } finally {
      setConfLoading(false)
    }
  }, [activeCompanyId])

  useEffect(() => { loadHeatmap() }, [loadHeatmap])
  useEffect(() => { loadConflicts() }, [loadConflicts])

  const series = useMemo(() => {
    const rows = heatmap?.rows || []
    return rows.map((r) => ({
      name: r.resource_name,
      data: (r.cells || []).map((c) => ({
        x: c.date?.slice(5) || c.date,
        y: Math.round(Number(c.utilisation_pct) || 0)
      }))
    }))
  }, [heatmap])

  const { isDark } = useChartTheme()

  const options = useMemo(() => ({
    chart: {
      type: 'heatmap',
      toolbar: { show: false },
      fontFamily: 'inherit',
      background: 'transparent',
    },
    dataLabels: { enabled: false },
    theme: {
      mode: isDark ? 'dark' : 'light',
    },
    stroke: {
      show: true,
      width: 2,
      colors: [isDark ? '#1a2232' : '#ffffff'],
    },
    plotOptions: {
      heatmap: {
        radius: 3,
        enableShades: false,
        colorScale: {
          ranges: [
            { from: 0, to: 0, color: isDark ? '#1e293b' : '#eef0f3', name: 'idle' },
            { from: 1, to: 80, color: '#5cc184', name: 'healthy' },
            { from: 81, to: 100, color: '#f0934e', name: 'high' },
            { from: 101, to: 1000, color: '#e96767', name: 'over' },
          ],
        },
      },
    },
    xaxis: {
      type: 'category',
      labels: {
        style: {
          colors: isDark ? '#94a3b8' : '#64748b',
          fontSize: '12px',
        },
      },
      axisBorder: {
        show: false,
      },
      axisTicks: {
        color: isDark ? '#334155' : '#cbd5e1',
      },
    },
    yaxis: {
      labels: {
        style: {
          colors: isDark ? '#94a3b8' : '#64748b',
          fontSize: '12px',
        },
      },
    },
    legend: {
      position: 'top',
      labels: {
        colors: isDark ? '#cbd5e1' : '#475569',
      },
    },
    tooltip: {
      theme: isDark ? 'dark' : 'light',
      y: {
        formatter: (val) => `${val}% utilisation`,
      },
    },
    grid: {
      borderColor: isDark ? '#1e293b' : '#f1f5f9',
      padding: {
        top: 0,
        right: 10,
        bottom: 0,
        left: 10,
      },
    },
  }), [isDark])

  const resolveConflict = async (c) => {
    try {
      await capacityApi.resolveConflict(c.id, {})
      showToast('Conflict resolved.', 'success')
      loadConflicts()
    } catch (err) {
      showToast(err.message || 'Failed to resolve.', 'danger')
    }
  }

  // 7. FilterContainer states
  const activeFilterCount = useMemo(() => {
    return [
      scope,
      refVal,
    ].filter(Boolean).length
  }, [scope, refVal])

  const appliedFilters = useMemo(() => {
    const arr = []
    if (scope) {
      arr.push({
        key: 'scope',
        label: 'Scope',
        value: scopeOptions.find((o) => o.value === scope)?.label || scope,
      })
    }
    if (refVal) {
      arr.push({
        key: 'ref',
        label: refLabel,
        value: refOptions.find((o) => o.value === refVal)?.label || refVal,
      })
    }
    return arr
  }, [scope, refVal, scopeOptions, refOptions, refLabel])

  const handleRemoveFilter = useCallback((key) => {
    if (key === 'scope') {
      setScope('company')
      setRefVal('')
    }
    if (key === 'ref') setRefVal('')
  }, [])

  const handleClearFilters = useCallback(() => {
    setScope('company')
    setRefVal('')
    setFrom(isoOffset(0))
    setTo(isoOffset(13))
  }, [])

  if (!activeCan.view) return <AccessDeniedView />

  return (
    <>
      <AllocationFilters
        activeFilterCount={activeFilterCount}
        appliedFilters={appliedFilters}
        onRemoveFilter={handleRemoveFilter}
        onClearFilters={handleClearFilters}
        scopeOptions={scopeOptions}
        scope={scope}
        setScope={setScope}
        refOptions={refOptions}
        refVal={refVal}
        setRefVal={setRefVal}
        refLabel={refLabel}
        isRefEnabled={isRefEnabled}
        utilsLoading={utilsLoading}
        from={from}
        setFrom={setFrom}
        to={to}
        setTo={setTo}
      />

      <Card className="border mb-3">
        <CardHeader className="py-2 border-bottom">
          <div className="d-flex justify-content-between align-items-center">
            <span className="fw-semibold fs-13 d-flex align-items-center gap-1">
              <IconifyIcon icon="solar:fire-broken" className="text-primary" />Utilisation heatmap
            </span>
            <AppButton
              variant="soft-primary"
              size="sm"
              icon="solar:refresh-broken"
              loading={loading}
              onClick={loadHeatmap}
            >
              Refresh
            </AppButton>
          </div>
        </CardHeader>
        <CardBody>
          {loading ? (
            <div className="text-center py-5 text-muted">
              <Spinner animation="border" size="sm" className="me-2" />Loading…
            </div>
          ) : series.length === 0 ? (
            <InfoAlert variant="info" className="mb-0">
              No resources/utilisation in this window.
            </InfoAlert>
          ) : (
            <ChartPanel
              title="Resource utilisation"
              subtitle={`${series.length} resources · ${from || ''} → ${to || ''}`}
              scope={projectCode}
              bordered={false}
              className="px-0">
              <ReactApexChart
                options={options}
                series={series}
                type="heatmap"
                height={Math.min(120 + series.length * 36, 560)}
              />
            </ChartPanel>
          )}
        </CardBody>
      </Card>

      <ConflictRegisterCard
        conflicts={conflicts}
        confLoading={confLoading}
        activeCan={activeCan}
        resolveConflict={resolveConflict}
        loadConflicts={loadConflicts}
        severityOptions={severityOptions}
        typeOptions={typeOptions}
        statusOptions={statusOptions}
      />
    </>
  )
}

export default AllocationTab
