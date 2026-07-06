'use client'

import { useCallback, useEffect, useState, useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import FilterContainer from '@/components/ui/FilterContainer'
import SmartTableSection from '@/components/table/SmartTableSection'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useModuleFilters from '@/hooks/useModuleFilters'
import useFetchList from '@/hooks/useFetchList'
import { showToast } from '@/utils/toast'
import { riskApi } from '../../utils/riskApi'
import RiskModal from '../modals/RiskModal'
import AssessModal from '../modals/AssessModal'
import ResponsesModal from '../modals/ResponsesModal'
import useRiskTableConfig from '../../hooks/useRiskTableConfig'
import { useModal } from '@/hooks/useModalView'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'

const LEVEL_OPTIONS = [
  { value: 'project', label: 'Project' },
  { value: 'company', label: 'Company' },
  { value: 'portfolio', label: 'Portfolio' },
]

const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
]

export default function RegisterTab({
  projectCode,
  companyId,
  can,
  threatTypeOptions,
  responseStrategyOptions,
  riskStatusOptions,
  probabilityLevelOptions,
  impactLevelOptions,
  riskCategoryOptions,
  employeeOptions,
  projectScheduleOptions,
  scheduleTaskOptions,
  setScheduleId,
}) {
  const [selected, setSelected] = useState(null)
  const editModal = useModal()
  const assessModal = useModal()
  const respModal = useModal()

  const [historyModalState, setHistoryModalState] = useState({
    open: false,
    fetchData: null,
    modelName: '',
  })

  const openHistory = useCallback((fetchData, modelName) => {
    setHistoryModalState({
      open: true,
      fetchData,
      modelName,
    })
  }, [])

  const {
    pageNo: page,
    pageSize,
    searchText,
    setSearchText,
    patchUrl,
    activeFilters,
    activeFilterCount,
    handleFilterChange,
    handleClearFilters,
  } = useModuleFilters({
    selectedCompany: companyId,
    setSelectedCompany: () => {},
    filterKeys: ['level', 'status', 'priority', 'risk_type', 'category', 'owner'],
    defaultPageSize: 20,
  })

  const fetchRisks = useCallback(
    (cId, size, pageNum, filters) => {
      return riskApi.list(projectCode, {
        page: pageNum,
        page_size: size,
        ...filters,
      })
    },
    [projectCode]
  )

  const {
    dataList: rows,
    pagination,
    loading,
    fetchList,
  } = useFetchList(fetchRisks)

  const loadRisks = useCallback(() => {
    if (projectCode) {
      fetchList(companyId, page, pageSize, activeFilters)
    }
  }, [fetchList, companyId, projectCode, page, pageSize, activeFilters])

  useEffect(() => {
    loadRisks()
  }, [loadRisks])

  const act = async (fn, msg) => {
    try {
      await fn()
      showToast(msg, 'success')
      loadRisks()
    } catch (err) {
      showToast(err.message || 'Action failed.', 'danger')
    }
  }

  const { columns, actions } = useRiskTableConfig({
    can,
    onAssess: (r) => {
      setSelected(r)
      assessModal.show()
    },
    onResponses: (r) => {
      setSelected(r)
      respModal.show()
    },
    onEdit: (r) => {
      setSelected(r)
      editModal.show()
    },
    onClose: (r) => {
      act(
        () => riskApi.close(r.id, { closure_reason: 'Closed from register' }),
        'Risk closed.'
      )
    },
    onDelete: (r) => act(() => riskApi.remove(r.id), 'Risk deleted.'),
    onHistory: (r) => openHistory(() => riskApi.getHistory(r.id), `Risk: ${r.title}`),
  })

  const appliedFilters = useMemo(() => {
    const list = []
    if (activeFilters.level) {
      list.push({ key: 'level', label: 'Level', value: activeFilters.level })
    }
    if (activeFilters.status) {
      const opt = riskStatusOptions.find((o) => o.value === activeFilters.status)
      list.push({ key: 'status', label: 'Status', value: opt ? opt.label : activeFilters.status })
    }
    if (activeFilters.priority) {
      list.push({ key: 'priority', label: 'Priority', value: activeFilters.priority })
    }
    if (activeFilters.risk_type) {
      const opt = threatTypeOptions.find((o) => o.value === activeFilters.risk_type)
      list.push({ key: 'risk_type', label: 'Type', value: opt ? opt.label : activeFilters.risk_type })
    }
    if (activeFilters.category) {
      const opt = riskCategoryOptions.find((o) => o.value === activeFilters.category)
      list.push({ key: 'category', label: 'Category', value: opt ? opt.label : activeFilters.category })
    }
    if (activeFilters.owner) {
      const opt = employeeOptions.find((o) => o.value === activeFilters.owner)
      list.push({ key: 'owner', label: 'Owner', value: opt ? opt.label : activeFilters.owner })
    }
    return list
  }, [activeFilters, riskStatusOptions, threatTypeOptions, riskCategoryOptions, employeeOptions])

  const handleRemoveFilter = (key) => {
    handleFilterChange(key, '')
  }

  const headerActions = useMemo(
    () => (
      <div className="d-flex align-items-center gap-2">
        {can.create && (
          <AppButton
            variant="primary"
            size="sm"
            icon="solar:add-circle-broken"
            onClick={() => {
              setSelected(null)
              editModal.show()
            }}
          >
            New Risk
          </AppButton>
        )}
        <ModelHistoryButton
          show={can.auditViewModel}
          onClick={() => openHistory(() => riskApi.getModelHistory(), 'Risk Model History')}
        />
      </div>
    ),
    [can.create, can.auditViewModel, editModal, openHistory]
  )

  return (
    <>
      <FilterContainer
        activeFilterCount={activeFilterCount}
        appliedFilters={appliedFilters}
        onRemoveFilter={handleRemoveFilter}
      >
        <Row className="g-2">
          <Col xs={12} sm={6} md={4} lg={2}>
            <UniversalSearchableDropdown
              options={LEVEL_OPTIONS}
              value={activeFilters.level || ''}
              label="Level"
              onChange={(e) => handleFilterChange('level', e.target.value)}
              placeholder="All"
              showIcon={false}
            />
          </Col>
          <Col xs={12} sm={6} md={4} lg={2}>
            <UniversalSearchableDropdown
              options={threatTypeOptions}
              value={activeFilters.risk_type || ''}
              label="Type"
              onChange={(e) => handleFilterChange('risk_type', e.target.value)}
              placeholder="All"
              showIcon={false}
            />
          </Col>
          <Col xs={12} sm={6} md={4} lg={2}>
            <UniversalSearchableDropdown
              options={riskStatusOptions}
              value={activeFilters.status || ''}
              label="Status"
              onChange={(e) => handleFilterChange('status', e.target.value)}
              placeholder="All"
              showIcon={false}
            />
          </Col>
          <Col xs={12} sm={6} md={4} lg={2}>
            <UniversalSearchableDropdown
              options={PRIORITY_OPTIONS}
              value={activeFilters.priority || ''}
              label="Priority"
              onChange={(e) => handleFilterChange('priority', e.target.value)}
              placeholder="All"
              showIcon={false}
            />
          </Col>
          <Col xs={12} sm={6} md={4} lg={2}>
            <UniversalSearchableDropdown
              options={riskCategoryOptions}
              value={activeFilters.category || ''}
              label="Category"
              onChange={(e) => handleFilterChange('category', e.target.value)}
              placeholder="All"
              showIcon={false}
            />
          </Col>
          <Col xs={12} sm={6} md={4} lg={2}>
            <UniversalSearchableDropdown
              options={employeeOptions}
              value={activeFilters.owner || ''}
              label="Owner"
              onChange={(e) => handleFilterChange('owner', e.target.value)}
              placeholder="All"
              showIcon={false}
            />
          </Col>
        </Row>
        <div className="d-flex justify-content-end gap-2 mt-2">
          <AppButton
            variant="soft-secondary"
            size="sm"
            onClick={handleClearFilters}
            disabled={activeFilterCount === 0}
          >
            Clear Filters
          </AppButton>
        </div>
      </FilterContainer>

      <SmartTableSection
        data={rows}
        columns={columns}
        actions={actions}
        pagination={pagination}
        tableLoading={loading}
        pageSize={pageSize}
        onPageSizeChange={(sz) => patchUrl({ page_size: String(sz), page: '1' })}
        onPageChange={(p) => patchUrl({ page: String(p) })}
        company={companyId}
        emptyText="No risks logged."
        headerActions={headerActions}
        title="Risks"
        titleIcon="solar:danger-triangle-broken"
        titleBadge={pagination.totalRecords || 0}
        searchText={searchText}
        onSearchChange={setSearchText}
        searchPlaceholder="search by title, risk ref, description"
      />

      <RiskModal
        show={editModal.open}
        onHide={editModal.hide}
        projectCode={projectCode}
        companyId={companyId}
        record={selected}
        onSuccess={loadRisks}
        threatTypeOptions={threatTypeOptions}
        responseStrategyOptions={responseStrategyOptions}
        riskStatusOptions={riskStatusOptions}
        probabilityLevelOptions={probabilityLevelOptions}
        impactLevelOptions={impactLevelOptions}
        riskCategoryOptions={riskCategoryOptions}
        employeeOptions={employeeOptions}
        projectScheduleOptions={projectScheduleOptions}
        scheduleTaskOptions={scheduleTaskOptions}
        setScheduleId={setScheduleId}
      />
      <AssessModal
        show={assessModal.open}
        onHide={assessModal.hide}
        risk={selected}
        onSuccess={loadRisks}
        probabilityLevelOptions={probabilityLevelOptions}
        impactLevelOptions={impactLevelOptions}
      />
      <ResponsesModal
        show={respModal.open}
        onHide={respModal.hide}
        risk={selected}
        can={can}
        responseStrategyOptions={responseStrategyOptions}
      />
      <RecordHistoryModal
        show={historyModalState.open}
        onHide={() => setHistoryModalState({ open: false, fetchData: null, modelName: '' })}
        fetchData={historyModalState.fetchData}
        modelName={historyModalState.modelName}
      />
    </>
  )
}
