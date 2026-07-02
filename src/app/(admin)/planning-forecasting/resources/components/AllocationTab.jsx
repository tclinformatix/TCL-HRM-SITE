'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import { Badge, Card, CardBody, CardHeader, Col, Form, Row, Spinner, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import useModuleUtils from '@/hooks/useModuleUtils'
import FilterContainer from '@/components/ui/FilterContainer'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { planningCommonApi } from '../../_shared/planningApi'
import { capacityApi, teamApi, resourceApi } from '../utils/resourceApi'
import formatDate from '@/utils/formatDate'
import formatDateText from '@/utils/formatDateText'
import formatTime from '@/utils/formatTime'

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false })

const isoOffset = (days) => {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}

/** Allocation heatmap (resource × day utilisation %) + the resource conflict register. */
const AllocationTab = ({ companyId, can }) => {
  const [from, setFrom] = useState(isoOffset(0))
  const [to, setTo] = useState(isoOffset(13))
  const [heatmap, setHeatmap] = useState(null)
  const [loading, setLoading] = useState(false)
  const [conflicts, setConflicts] = useState([])
  const [confLoading, setConfLoading] = useState(false)

  // 1. Dynamic Ref state when scope changes
  const [scope, setScope] = useState('')
  const [refVal, setRefVal] = useState('')
  const [refOptions, setRefOptions] = useState([])
  const [refLoading, setRefLoading] = useState(false)

  // 2. Conflict filters
  const [selectedSeverity, setSelectedSeverity] = useState('')
  const [selectedType, setSelectedType] = useState('')
  const [selectedStatus, setSelectedStatus] = useState('')

  // 3. Fetch capacity utils
  const {
    initLoading: utilsLoading,
    resource_severity = {},
    resource_conflict_type = {},
    resource_conflict_status = {},
  } = useModuleUtils(
    capacityApi.utils,
    {
      resource_severity: { default: {}, deps: [companyId] },
      resource_conflict_type: { default: {}, deps: [companyId] },
      resource_conflict_status: { default: {}, deps: [companyId] },
      companies: { default: [], deps: [companyId] },
    },
    {
      companyId,
      setSelectedCompany: () => {},
      urlKey: 'company_id',
    }
  )

  const severityOptions = useOpt(resource_severity)
  const typeOptions = useOpt(resource_conflict_type)
  const statusOptions = useOpt(resource_conflict_status)

  const SCOPE_OPTIONS = useMemo(() => [
    { value: 'project', label: 'Project' },
    { value: 'team', label: 'Team' },
    { value: 'resource', label: 'Resource' },
  ], [])

  // 4. Fetch dynamic ref options depending on scope
  useEffect(() => {
    setRefVal('')
    setRefOptions([])
    if (!scope || !companyId) return

    let active = true
    setRefLoading(true)

    const fetchRefOptions = async () => {
      try {
        if (scope === 'project') {
          const data = await planningCommonApi.getUtils(companyId)
          if (!active) return
          const list = data?.projects || []
          setRefOptions(list.map((p) => ({ value: String(p.project_code), label: p.project_name || p.project_code })))
        } else if (scope === 'team') {
          const data = await teamApi.list(companyId, { page_size: 500 })
          if (!active) return
          const list = data?.results || data?.data || data || []
          setRefOptions(list.map((t) => ({ value: String(t.id), label: t.name || t.code || '—' })))
        } else if (scope === 'resource') {
          const data = await resourceApi.list(companyId, { page_size: 500 })
          if (!active) return
          const list = data?.results || data?.data || data || []
          setRefOptions(list.map((r) => ({ value: String(r.id), label: r.name || r.code || '—' })))
        }
      } catch (err) {
        showToast(`Failed to load ${scope} options.`, 'danger')
      } finally {
        if (active) setRefLoading(false)
      }
    }

    fetchRefOptions()

    return () => {
      active = false
    }
  }, [scope, companyId])

  // 5. Load Heatmap data
  const loadHeatmap = useCallback(async () => {
    if (!companyId) return
    setLoading(true)
    try {
      const data = await capacityApi.heatmap(companyId, {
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
  }, [companyId, from, to, scope, refVal])

  // 6. Load Conflicts data
  const loadConflicts = useCallback(async () => {
    if (!companyId) return
    setConfLoading(true)
    try {
      const data = await capacityApi.conflicts(companyId, {
        severity: selectedSeverity || undefined,
        conflict_type: selectedType || undefined,
        status: selectedStatus || undefined,
      })
      setConflicts(data?.results || data?.data || data || [])
    }
    catch (err) {
      showToast(err.message || 'Failed to load conflicts.', 'danger')
    } finally {
      setConfLoading(false)
    }
  }, [companyId, selectedSeverity, selectedType, selectedStatus])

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

  const options = useMemo(() => ({
    chart: { type: 'heatmap', toolbar: { show: false }, fontFamily: 'inherit' },
    dataLabels: { enabled: false },
    colors: ['#604ae3'],
    plotOptions: {
      heatmap: {
        radius: 2,
        colorScale: {
          ranges: [
            { from: 0, to: 0, color: '#eef0f3', name: 'idle' },
            { from: 1, to: 80, color: '#5cc184', name: 'healthy' },
            { from: 81, to: 100, color: '#f0934e', name: 'high' },
            { from: 101, to: 1000, color: '#e96767', name: 'over' },
          ],
        },
      },
    },
    xaxis: { type: 'category' },
    legend: { position: 'top' },
  }), [])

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
      selectedSeverity,
      selectedType,
      selectedStatus,
    ].filter(Boolean).length
  }, [scope, refVal, selectedSeverity, selectedType, selectedStatus])

  const appliedFilters = useMemo(() => {
    const arr = []
    if (scope) {
      arr.push({
        key: 'scope',
        label: 'Scope',
        value: SCOPE_OPTIONS.find((o) => o.value === scope)?.label || scope,
      })
    }
    if (refVal) {
      arr.push({
        key: 'ref',
        label: 'Ref',
        value: refOptions.find((o) => o.value === refVal)?.label || refVal,
      })
    }
    if (selectedSeverity) {
      arr.push({
        key: 'severity',
        label: 'Severity',
        value: severityOptions.find((o) => o.value === selectedSeverity)?.label || selectedSeverity,
      })
    }
    if (selectedType) {
      arr.push({
        key: 'conflict_type',
        label: 'Conflict Type',
        value: typeOptions.find((o) => o.value === selectedType)?.label || selectedType,
      })
    }
    if (selectedStatus) {
      arr.push({
        key: 'status',
        label: 'Status',
        value: statusOptions.find((o) => o.value === selectedStatus)?.label || selectedStatus,
      })
    }
    return arr
  }, [scope, refVal, selectedSeverity, selectedType, selectedStatus, refOptions, severityOptions, typeOptions, statusOptions, SCOPE_OPTIONS])

  const handleRemoveFilter = useCallback((key) => {
    if (key === 'scope') {
      setScope('')
      setRefVal('')
    }
    if (key === 'ref') setRefVal('')
    if (key === 'severity') setSelectedSeverity('')
    if (key === 'conflict_type') setSelectedType('')
    if (key === 'status') setSelectedStatus('')
  }, [])

  const handleClearFilters = useCallback(() => {
    setScope('')
    setRefVal('')
    setFrom(isoOffset(0))
    setTo(isoOffset(13))
    setSelectedSeverity('')
    setSelectedType('')
    setSelectedStatus('')
  }, [])

  if (!companyId) return <InfoAlert variant="info">Select a company to view allocation.</InfoAlert>

  return (
    <>
      <FilterContainer
        activeFilterCount={activeFilterCount}
        appliedFilters={appliedFilters}
        onRemoveFilter={handleRemoveFilter}
      >
        <Row className="g-2 align-items-stretch">
          <Col xs={12} sm={6} md={4} lg className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              options={SCOPE_OPTIONS}
              value={scope}
              label="Scope"
              onChange={(e) => setScope(e.target.value)}
              placeholder="All"
              showIcon={false}
            />
          </Col>
          {scope && (
            <Col xs={12} sm={6} md={4} lg className="d-flex">
              <UniversalSearchableDropdown
                className="h-100 w-100 d-flex flex-column"
                options={refOptions}
                value={refVal}
                label={`${scope.charAt(0).toUpperCase() + scope.slice(1)} Ref`}
                onChange={(e) => setRefVal(e.target.value)}
                placeholder={refLoading ? 'Loading...' : 'Select'}
                showIcon={false}
                disabled={refLoading}
              />
            </Col>
          )}
          <Col xs={12} sm={6} md={4} lg className="d-flex">
            <div className="w-100 d-flex flex-column h-100 justify-content-end">
              <Form.Label className="mb-2 small fw-semibold">From</Form.Label>
              <Form.Control
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                style={{ height: 38 }}
              />
            </div>
          </Col>
          <Col xs={12} sm={6} md={4} lg className="d-flex">
            <div className="w-100 d-flex flex-column h-100 justify-content-end">
              <Form.Label className="mb-2 small fw-semibold">To</Form.Label>
              <Form.Control
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                style={{ height: 38 }}
              />
            </div>
          </Col>
          <Col xs={12} sm={6} md={4} lg className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              options={severityOptions}
              value={selectedSeverity}
              label="Severity"
              onChange={(e) => setSelectedSeverity(e.target.value)}
              placeholder={utilsLoading ? 'Loading...' : 'All'}
              showIcon={false}
              disabled={utilsLoading}
            />
          </Col>
          <Col xs={12} sm={6} md={4} lg className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              options={typeOptions}
              value={selectedType}
              label="Conflict Type"
              onChange={(e) => setSelectedType(e.target.value)}
              placeholder={utilsLoading ? 'Loading...' : 'All'}
              showIcon={false}
              disabled={utilsLoading}
            />
          </Col>
          <Col xs={12} sm={6} md={4} lg className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              options={statusOptions}
              value={selectedStatus}
              label="Conflict Status"
              onChange={(e) => setSelectedStatus(e.target.value)}
              placeholder={utilsLoading ? 'Loading...' : 'All'}
              showIcon={false}
              disabled={utilsLoading}
            />
          </Col>
          <Col xs={12} sm={6} md={4} lg="auto" className="d-flex align-items-end justify-content-end">
            <AppButton
              variant="outline-secondary"
              size="sm"
              onClick={handleClearFilters}
              style={{ height: 38 }}
              className="d-inline-flex align-items-center gap-1"
            >
              <IconifyIcon icon="solar:restart-broken" className="fs-16" /> Reset
            </AppButton>
          </Col>
        </Row>
      </FilterContainer>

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
            <ReactApexChart
              options={options}
              series={series}
              type="heatmap"
              height={Math.min(120 + series.length * 36, 560)}
            />
          )}
        </CardBody>
      </Card>

      <Card className="border">
        <CardHeader className="py-2 border-bottom">
          <div className="d-flex justify-content-between align-items-center">
            <span className="fw-semibold fs-13 d-flex align-items-center gap-1 text-danger">
              <IconifyIcon icon="solar:danger-triangle-broken" />Conflicts
            </span>
            <AppButton
              variant="soft-secondary"
              size="sm"
              icon="solar:refresh-broken"
              loading={confLoading}
              onClick={loadConflicts}
            >
              Refresh
            </AppButton>
          </div>
        </CardHeader>
        <CardBody>
          {confLoading ? (
            <div className="text-muted small">
              <Spinner size="sm" animation="border" className="me-2" />Loading…
            </div>
          ) : conflicts.length === 0 ? (
            <span className="text-muted small">No conflicts detected.</span>
          ) : (
            <Table responsive bordered hover className="align-middle mb-0">
              <thead className="bg-light-subtle">
                <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
                  <th>Resource</th>
                  <th>Type</th>
                  <th>Period</th>
                  <th>Severity</th>
                  <th>Detail</th>
                  <th className="text-center">Detected</th>
                  <th className="text-center">Status</th>
                  {can.update && <th className="text-end">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {conflicts.map((c) => {
                  const typeLabel = typeOptions.find((o) => o.value === c.conflict_type)?.label || (c.conflict_type || '').replace(/_/g, ' ') || '—'
                  const severityLabel = severityOptions.find((o) => o.value === c.severity)?.label || c.severity || '—'
                  const statusLabel = statusOptions.find((o) => o.value === c.status)?.label || c.status || '—'
                  
                  const periodText = c.period_start && c.period_end
                    ? `${formatDate(c.period_start)} – ${formatDate(c.period_end)}`
                    : c.period_start
                    ? `From ${formatDate(c.period_start)}`
                    : c.period_end
                    ? `Until ${formatDate(c.period_end)}`
                    : '—'

                  return (
                    <tr key={c.id}>
                      <td>
                        <div className="fw-semibold text-dark">{c.resource_name || '—'}</div>
                        <small className="text-muted font-monospace">{c.resource || ''}</small>
                      </td>
                      <td>{typeLabel}</td>
                      <td className="small text-nowrap">{periodText}</td>
                      <td>
                        <Badge
                          bg={c.severity === 'high' || c.severity === 'critical' ? 'danger' : c.severity === 'medium' ? 'warning' : 'secondary'}
                          className="text-capitalize"
                        >
                          {severityLabel}
                        </Badge>
                      </td>
                      <td style={{ whiteSpace: 'normal', minWidth: '180px' }}>
                        <div className="small text-muted">{c.detail || '—'}</div>
                        {c.resolved_at && (
                          <div className="xsmall text-success mt-1" style={{ fontSize: '0.72rem' }}>
                            Resolved by {c.resolved_by || 'system'} on {formatDateText(c.resolved_at)} {formatTime(c.resolved_at)}
                          </div>
                        )}
                      </td>
                      <td className="text-center small text-nowrap">
                        {c.detected_at ? `${formatDateText(c.detected_at)} ${formatTime(c.detected_at)}` : '—'}
                      </td>
                      <td className="text-capitalize text-center">
                        <Badge bg={c.status === 'resolved' ? 'success' : c.status === 'open' ? 'danger' : 'warning'}>
                          {statusLabel}
                        </Badge>
                      </td>
                      {can.update && (
                        <td className="text-end">
                          {c.status !== 'resolved' && (
                            <AppButton
                              variant="soft-success"
                              size="sm"
                              icon="solar:check-circle-broken"
                              onClick={() => resolveConflict(c)}
                            >
                              Resolve
                            </AppButton>
                          )}
                        </td>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </Table>
          )}
        </CardBody>
      </Card>
    </>
  )
}

export default AllocationTab
