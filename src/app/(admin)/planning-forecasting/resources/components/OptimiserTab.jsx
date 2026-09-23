'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Row, Col } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import { showToast } from '@/utils/toast'
import useModulePermissions from '@/hooks/useModulePermissions'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import FilterContainer from '@/components/ui/FilterContainer'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import TableView from '@/components/table/TableView'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import useModuleFilters from '@/hooks/useModuleFilters'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import { useOptimiserTableConfig } from '../hooks/useOptimiserTableConfig'
import { recommendationApi } from '../utils/resourceApi'

/** Optimiser — resource recommendations (generate / accept / dismiss). */
const OptimiserTab = ({ companyId, can }) => {
  const { can: moduleCan } = useModulePermissions('resource-planning')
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
  const taskOptions = useOpt(scheduleTasks, 'id', 'label')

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
  const [submitting, setSubmitting] = useState(false)

  const [confirmConfig, setConfirmConfig] = useState({
    show: false,
    actionName: '',
    message: '',
    variant: 'success',
    icon: 'solar:question-broken',
    onConfirm: () => {},
  })

  const closeConfirm = () => setConfirmConfig((prev) => ({ ...prev, show: false }))
  const triggerConfirm = (cfg) => setConfirmConfig({ ...cfg, show: true })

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

  const generate = () => {
    // Generate for the task the filter is already pointing at. The API takes a
    // `task` (and derives the window from its planned dates), but this only
    // ever sent the company -- so every recommendation came back with a null
    // task and null skill, and the Task and Required Skill columns the table is
    // built around were permanently "—". With "All Tasks" selected it still
    // ranks the whole pool, which is the API's other supported mode.
    const scopedTask = activeFilters.task || undefined
    const scopeLabel = scopedTask
      ? (taskOptions.find((o) => o.value === scopedTask)?.label || 'the selected task')
      : null
    triggerConfirm({
      actionName: 'Generate',
      variant: 'primary',
      icon: 'solar:refresh-broken',
      message: scopeLabel
        ? `Are you sure you want to generate new resource recommendations for "${scopeLabel}"?`
        : 'Are you sure you want to generate new resource recommendations for this company? Pick a task in the filters above to score candidates against that task instead.',
      onConfirm: async () => {
        setSubmitting(true)
        setGenerating(true)
        try {
          await recommendationApi.generate(companyId, { company_id: companyId, task: scopedTask })
          showToast('Recommendations generated.', 'success')
          load()
        } catch (err) {
          showToast(err.message || 'Failed to generate.', 'danger')
        } finally {
          setSubmitting(false)
          setGenerating(false)
          closeConfirm()
        }
      }
    })
  }

  const accept = useCallback((r) => {
    triggerConfirm({
      actionName: 'Accept',
      variant: 'success',
      icon: 'solar:check-circle-broken',
      message: `Are you sure you want to accept the recommendation for "${r.recommended_resource_name || 'this resource'}"?`,
      onConfirm: async () => {
        setSubmitting(true)
        try {
          await recommendationApi.accept(r.id)
          showToast('Accepted.', 'success')
          load()
        } catch (err) {
          showToast(err.message, 'danger')
        } finally {
          setSubmitting(false)
          closeConfirm()
        }
      }
    })
  }, [load])

  const dismiss = useCallback((r) => {
    triggerConfirm({
      actionName: 'Dismiss',
      variant: 'danger',
      icon: 'solar:close-circle-broken',
      message: `Are you sure you want to dismiss the recommendation for "${r.recommended_resource_name || 'this resource'}"?`,
      onConfirm: async () => {
        setSubmitting(true)
        try {
          await recommendationApi.dismiss(r.id)
          showToast('Dismissed.', 'success')
          load()
        } catch (err) {
          showToast(err.message, 'danger')
        } finally {
          setSubmitting(false)
          closeConfirm()
        }
      }
    })
  }, [load])

  // 4. Memoized table configuration hook
  const { columns, actions } = useOptimiserTableConfig({
    can: activeCan,
    onAccept: accept,
    onDismiss: dismiss,
  })

  // 5. Memoized applied filters for badges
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

  // 6. Conditional returns MUST happen after all hook executions to avoid Rule of Hooks violations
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

      <TableView
        data={rows}
        columns={columns}
        actions={actions}
        can={activeCan}
        loading={loading}
        showSerial={false}
        emptyText="No recommendations yet. Click Generate to produce skill-matched suggestions."
      />

      <ActionConfirmModal
        show={confirmConfig.show}
        onHide={closeConfirm}
        onConfirm={confirmConfig.onConfirm}
        actionName={confirmConfig.actionName}
        variant={confirmConfig.variant}
        icon={confirmConfig.icon}
        message={confirmConfig.message}
        submitting={submitting}
      />
    </>
  )
}

export default OptimiserTab
