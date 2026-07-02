'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Spinner, Table, Row, Col } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import { showToast } from '@/utils/toast'
import StatusBadge from '@/components/planning/StatusBadge'
import useModulePermissions from '@/hooks/useModulePermissions'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import FilterContainer from '@/components/ui/FilterContainer'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useModuleFilters from '@/hooks/useModuleFilters'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import { recommendationApi } from '../utils/resourceApi'

/** Optimiser — resource recommendations (generate / accept / dismiss). */
const OptimiserTab = ({ companyId, can }) => {
  const { can: moduleCan } = useModulePermissions('resource-optimiser')
  const activeCan = useMemo(() => ({ ...moduleCan, ...can }), [moduleCan, can])

  // 1. Fetch Lookups (Utils) using useModuleUtils
  const {
    initLoading: utilsLoading,
    status: statusMap = {},
    schedule_task: scheduleTasks = [],
  } = useModuleUtils(
    recommendationApi.utils,
    {
      status: { default: {}, deps: [companyId] },
      schedule_task: { default: [], deps: [companyId] },
    },
    {
      companyId,
      setSelectedCompany: () => {},
      urlKey: 'company_id',
    }
  )

  const statusOptions = useOpt(statusMap)
  const taskOptions = useOpt(scheduleTasks, 'id', 'schedule__title')

  // 2. Sync Filters with URL using useModuleFilters
  const {
    activeFilters,
    activeFilterCount,
    handleFilterChange,
    handleClearFilters,
  } = useModuleFilters({
    selectedCompany: companyId,
    setSelectedCompany: () => {},
    filterKeys: ['task', 'status'],
    urlCompanyKey: 'company_id',
  })

  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [generating, setGenerating] = useState(false)

  // 3. Load function
  const load = useCallback(async () => {
    if (!companyId) return
    setLoading(true)
    try {
      const data = await recommendationApi.list({
        company_id: companyId,
        task: activeFilters.task || undefined,
        status: activeFilters.status || undefined,
      })
      setRows(data?.results || data || [])
    } catch (err) {
      showToast(err.message || 'Failed to load recommendations.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId, activeFilters.task, activeFilters.status])

  useEffect(() => {
    load()
  }, [load])

  const generate = async () => {
    setGenerating(true)
    try {
      await recommendationApi.generate(companyId, { company_id: companyId })
      showToast('Recommendations generated.', 'success')
      load()
    } catch (err) {
      showToast(err.message || 'Failed to generate.', 'danger')
    } finally {
      setGenerating(false)
    }
  }

  const accept = async (r) => {
    try {
      await recommendationApi.accept(r.id)
      showToast('Accepted.', 'success')
      load()
    } catch (err) {
      showToast(err.message, 'danger')
    }
  }

  const dismiss = async (r) => {
    try {
      await recommendationApi.dismiss(r.id)
      showToast('Dismissed.', 'success')
      load()
    } catch (err) {
      showToast(err.message, 'danger')
    }
  }

  // 4. Memoized applied filters for badges
  const appliedFilters = useMemo(() => {
    const arr = []
    if (activeFilters.task) {
      const match = taskOptions.find((o) => o.value === activeFilters.task)
      arr.push({
        key: 'task',
        label: 'Task',
        value: match ? match.label : activeFilters.task,
      })
    }
    if (activeFilters.status) {
      const match = statusOptions.find((o) => o.value === activeFilters.status)
      arr.push({
        key: 'status',
        label: 'Status',
        value: match ? match.label : activeFilters.status,
      })
    }
    return arr
  }, [activeFilters.task, activeFilters.status, taskOptions, statusOptions])

  // 5. Conditional returns MUST happen after all hook executions to avoid Rule of Hooks violations
  if (!activeCan.view) return <AccessDeniedView />
  if (!companyId) return <InfoAlert variant="info">Select a company to view the optimiser.</InfoAlert>

  return (
    <>
      <FilterContainer
        activeFilterCount={activeFilterCount}
        appliedFilters={appliedFilters}
        onRemoveFilter={(key) => handleFilterChange(key, '')}
      >
        <Row className="g-2 align-items-stretch">
          <Col xs={12} sm={6} md={5} lg className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              options={taskOptions}
              value={activeFilters.task || ''}
              label="Task"
              onChange={(e) => handleFilterChange('task', e.target.value)}
              placeholder={utilsLoading ? 'Loading Tasks...' : 'All Tasks'}
              showIcon={false}
              disabled={!companyId || utilsLoading}
            />
          </Col>
          <Col xs={12} sm={6} md={5} lg className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              options={statusOptions}
              value={activeFilters.status || ''}
              label="Status"
              onChange={(e) => handleFilterChange('status', e.target.value)}
              placeholder={utilsLoading ? 'Loading Statuses...' : 'All Statuses'}
              showIcon={false}
              disabled={!companyId || utilsLoading}
            />
          </Col>
          <Col xs={12} sm={12} md={2} lg="auto" className="d-flex align-items-end justify-content-end">
            <AppButton
              variant="outline-secondary"
              size="sm"
              onClick={handleClearFilters}
              style={{ height: 38 }}
              className="d-inline-flex align-items-center gap-1"
              disabled={!companyId || utilsLoading}
            >
              <IconifyIcon icon="solar:restart-broken" className="fs-16" /> Reset
            </AppButton>
          </Col>
        </Row>
      </FilterContainer>

      <div className="d-flex justify-content-between align-items-center mb-2">
        <span className="text-muted small d-flex align-items-center gap-1">
          <IconifyIcon icon="solar:magic-stick-3-broken" className="text-primary" />
          Resource recommendations by skill/fit score
        </span>
        {activeCan.create && (
          <AppButton
            variant="primary"
            size="sm"
            icon="solar:refresh-broken"
            loading={generating}
            onClick={generate}
          >
            Generate
          </AppButton>
        )}
      </div>

      {loading ? (
        <div className="text-center py-5 text-muted">
          <Spinner animation="border" size="sm" className="me-2" />
          Loading…
        </div>
      ) : rows.length === 0 ? (
        <InfoAlert variant="info" className="mb-0">
          No recommendations yet. Click Generate to produce skill-matched suggestions.
        </InfoAlert>
      ) : (
        <Table responsive bordered hover className="align-middle mb-0">
          <thead className="bg-light-subtle">
            <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
              <th>Task</th>
              <th>Required Skill</th>
              <th>Recommended</th>
              <th className="text-center">Score</th>
              <th className="text-center">Status</th>
              <th className="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.task_name || '—'}</td>
                <td>{r.skill_name || '—'}</td>
                <td>
                  <span className="fw-medium">{r.recommended_resource_name || '—'}</span>
                  {r.resource_type && (
                    <Badge bg="light" className="text-dark border ms-2 text-capitalize">
                      {r.resource_type}
                    </Badge>
                  )}
                </td>
                <td className="text-center">
                  <Badge bg="info">{r.score ?? '—'}</Badge>
                </td>
                <td className="text-center">
                  <StatusBadge value={r.status} />
                </td>
                <td className="text-end text-nowrap">
                  {activeCan.update && r.status !== 'accepted' && (
                    <AppButton
                      variant="soft-success"
                      size="sm"
                      icon="solar:check-circle-broken"
                      title="Accept"
                      onClick={() => accept(r)}
                    />
                  )}
                  {activeCan.update && r.status !== 'dismissed' && (
                    <AppButton
                      variant="soft-danger"
                      size="sm"
                      icon="solar:close-circle-broken"
                      title="Dismiss"
                      className="ms-1"
                      onClick={() => dismiss(r)}
                    />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </>
  )
}

export default OptimiserTab
