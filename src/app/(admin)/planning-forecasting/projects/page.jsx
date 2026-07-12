'use client'

import { useCallback, useEffect, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useFetchList from '@/hooks/useFetchList'
import useModuleUtils from '@/hooks/useModuleUtils'
import useModuleFilters from '@/hooks/useModuleFilters'
import useModulePermissions from '@/hooks/useModulePermissions'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import useOpt from '@/hooks/useOpt'

// Module-Specific API, Components, and Table Config
import { projectsApi } from './utils/projectsApi'
import ProjectFilters from './components/ProjectFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useProjectTableConfig } from './hooks/useProjectTableConfig'

const PAGE_SIZE = 20

const ProjectsExplorerPage = () => {
  const router = useRouter()
  const [company, setCompany] = useState('')

  // 1. Fetch Module Permissions
  const { loading: permissionsLoading, can } = useModulePermissions('planning-program')

  // 2. Fetch Lookups (Utils)
  const {
    initLoading,
    companies = [],
  } = useModuleUtils(
    projectsApi.getUtils,
    {
      companies: [],
    },
    {
      companyId: company,
      setCompanyId: setCompany,
      urlKey: 'company_id',
    }
  )

  // 3. Fetch Paginated List
  const {
    dataList: projects,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchProjects,
  } = useFetchList(
    (companyId, size, pageNum, activeFilters) => {
      return projectsApi.list(companyId, {
        page: pageNum,
        page_size: size,
        search: activeFilters.search,
      })
    },
    {
      errorMessage: 'Failed to fetch projects.',
    }
  )

  // 4. Sync Filters and Pagination with URL
  const {
    pageNo,
    pageSize,
    searchText,
    setSearchText,
    patchUrl,
    activeFilters,
    handleClearFilters: handleResetFilter,
    handleCompanyChange,
  } = useModuleFilters({
    selectedCompany: company,
    setSelectedCompany: setCompany,
    filterKeys: [],
    urlCompanyKey: 'company_id',
    defaultPageSize: PAGE_SIZE,
  })

  // 5. Fetch list when parameters change
  useEffect(() => {
    if (company && !initLoading) {
      fetchProjects(company, pageNo, pageSize, activeFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchProjects, initLoading])

  // 6. Setup Record Actions
  const recordActions = useRecordActions({
    modelName: 'Project',
    basePath: '/planning-forecasting/projects',
    selectedCompany: company,
    urlCompanyKey: 'company_id',
  })

  // Overriding standard navigation to route by row.project_code instead of row.id
  const handleView = useCallback(
    (row) => {
      if (row?.project_code) {
        router.push(`/planning-forecasting/projects/${row.project_code}?company_id=${company}`)
      }
    },
    [router, company]
  )

  // Table Columns and Actions Configuration Hook
  const { columns, actions, searchPlaceholder } = useProjectTableConfig({
    onView: handleView,
  })

  // Memoized standardized dropdown options
  const companyOptions = useOpt(companies, 'id', 'company_name')

  return (
    <PageAccessGuard featureName="planning-program" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Planning & Forecasting"
        title="Projects"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title="Projects" />
        <Row>
          <Col xl={12}>
            <ProjectFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              filters={activeFilters}
              onClearFilters={handleResetFilter}
            />

            <SmartTableSection
              data={projects}
              columns={columns}
              actions={actions}
              can={can}
              searchPlaceholder={searchPlaceholder}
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
              onRowClick={handleView}
              emptyText="No projects found for this company."
              selectCompanyText="Select a company to load projects."
            />
          </Col>
        </Row>

        {/* Global Action Modals */}
        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default ProjectsExplorerPage
