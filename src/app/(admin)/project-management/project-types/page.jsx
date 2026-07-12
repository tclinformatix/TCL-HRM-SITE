'use client'

import { useEffect, useState, useMemo, useCallback } from 'react'
import { Col, Row } from 'react-bootstrap'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import { useModal } from '@/hooks/useModalView'
import useFetchList from '@/hooks/useFetchList'
import useModuleUtils from '@/hooks/useModuleUtils'
import useModuleFilters from '@/hooks/useModuleFilters'
import useModulePermissions from '@/hooks/useModulePermissions'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'

// Module-Specific API, Components, and Table Config
import { projectTypeApi } from './utils/projectTypeApi'
import ProjectTypeFilters from './components/ProjectTypeFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useProjectTypeTableConfig } from './hooks/useProjectTypeTableConfig'
import CreateProjectTypeModal from './components/CreateProjectTypeModal'

export default function ProjectTypesPage() {
  const FEATURE_NAME = 'project-types'
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME)
  const [company, setCompany] = useState('')

  // 1. Fetch Lookups (Utils)
  const {
    initLoading,
    refetch: refetchUtils,
    companies = [],
  } = useModuleUtils(
    projectTypeApi.getUtils,
    {
      companies: [],
    },
    {
 companyId: company,
setCompanyId: setCompany 
}
  )

  // 2. Sync Filters and Pagination with URL
  const {
    pageNo,
    pageSize,
    searchText,
    setSearchText,
    patchUrl,
    activeFilters,
    handleCompanyChange,
  } = useModuleFilters({
    selectedCompany: company,
    setSelectedCompany: setCompany,
    filterKeys: [],
  })

  // Adapter for useFetchList positional arguments mapping to projectTypeApi positional args
  const fetchProjectTypesList = useCallback(async (companyId, size, pageNum, filters) => {
    return projectTypeApi.get(companyId, pageNum, size, filters?.search || '')
  }, [])

  // 3. Fetch Paginated List
  const {
    dataList: projectTypes,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchProjectTypes,
  } = useFetchList(fetchProjectTypesList, {
    errorMessage: 'Failed to fetch project types.',
  })

  useEffect(() => {
    if (company && !initLoading) {
      fetchProjectTypes(company, pageNo, pageSize, activeFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchProjectTypes, initLoading])

  // Create Modal Setup
  const createModal = useModal()
  const [submitting, setSubmitting] = useState(false)

  const handleSaveProjectType = async (data) => {
    setSubmitting(true)
    try {
      await projectTypeApi.create(data)
      showToast('Project type created successfully.', 'success')
      createModal.hide()
      fetchProjectTypes(company, pageNo, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to create project type.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Row actions setup
  const recordActions = useRecordActions({
    modelName: 'Project Type',
    basePath: '/project-management/project-types',
    selectedCompany: company,
    deleteApiFn: projectTypeApi.delete,
    historyApiFn: projectTypeApi.getHistory,
    modelHistoryApiFn: projectTypeApi.getHistory,
    recordLabel: (row) => row?.type_name || 'Project Type',
    onDeleteSuccess: () => {
      refetchUtils()
      fetchProjectTypes(company, pageNo, pageSize, activeFilters)
    },
  })

  // Table columns & actions hook
  const { columns, actions } = useProjectTypeTableConfig({
    can,
    onView: recordActions.handleView,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
  })

  const companyOptions = useOpt(companies, 'id', 'company_name')

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Project Management"
        title="Project Types"
      >
        <PageTitle title="Project Types" />

        <Row>
          <Col xl={12}>
            <ProjectTypeFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              canCreate={can.create}
              canAuditViewModel={can.auditViewModel}
              onCreateProjectType={createModal.show}
              onOpenHistory={recordActions.modelHistoryModal.show}
              utilsLoading={initLoading}
            />

            <SmartTableSection
              data={projectTypes}
              columns={columns}
              actions={actions}
              searchPlaceholder="search by type name..."
              pagination={pagination}
              tableLoading={tableLoading}
              searchText={searchText}
              onSearchChange={setSearchText}
              pageSize={pageSize}
              onPageSizeChange={(size) => patchUrl({
 page_size: String(size),
page: '1' 
})}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              company={company}
              onRowClick={recordActions.handleView}
              emptyText="No project types found."
              selectCompanyText="Select a company to load project types."
            />
          </Col>
        </Row>

        <CreateProjectTypeModal
          show={createModal.open}
          onHide={createModal.hide}
          onSubmit={handleSaveProjectType}
          companies={companies}
          preselectedCompany={company}
          submitting={submitting}
        />

        {/* Global Action Modals (Delete / History / Model History) */}
        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}