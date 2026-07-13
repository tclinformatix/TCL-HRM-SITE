'use client'

import React, { useState, useEffect } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter } from 'next/navigation'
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

// Module-Specific API, Components, and Table Config
import { projectApi } from './utils/projectApi'
import ProjectFilters from './components/ProjectFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useProjectTableConfig } from './hooks/useProjectTableConfig'
import ProjectModal from './components/ProjectModal'
import { showToast } from '@/utils/toast'

export default function ProjectPage() {
  const FEATURE_NAME = 'project'
  const router = useRouter()
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME)
  const { can: projectTypeCan } = useModulePermissions('project-types')
  const [company, setCompany] = useState('')
  const [selectedLocation, setSelectedLocation] = useState(null)
  const [selectedProjectType, setSelectedProjectType] = useState(null)
  const [selectedManager, setSelectedManager] = useState(null)

  // 1. Sync Filters and Pagination with URL
  const {
    pageNo,
    pageSize,
    searchText,
    setSearchText,
    patchUrl,
    activeFilters,
    activeFilterCount,
    handleFilterChange,
    handleClearFilters,
    handleCompanyChange,
  } = useModuleFilters({
    selectedCompany: company,
    setSelectedCompany: setCompany,
    filterKeys: ['location_id', 'project_type', 'manager_id'],
  })

  // 2. Fetch Lookups (Utils) with Chained Dependencies
  const {
    initLoading,
    refetch: refetchUtils,
    companies = [],
    fetchLocation,
    fetchProject_types: fetchProjectTypes,
    fetchEmployees,
  } = useModuleUtils(
    projectApi.getUtils,
    {
      companies: [],
      location: {
        paginated: true,
        default: [],
        deps: [company],
        singularKey: 'location',
        searchParam: 'location_search',
      },
      project_types: {
        paginated: true,
        default: [],
        deps: [company],
        singularKey: 'project_types',
        searchParam: 'project_types_search',
      },
      employees: {
        paginated: true,
        default: [],
        deps: [company, activeFilters?.location_id],
        singularKey: 'employee',
        searchParam: 'employee_search',
        extraParams: () => ({
          location_id: activeFilters?.location_id || undefined,
        })
      },
    },
    {
      companyId: company,
      setCompanyId: setCompany,
      useParamsObject: true,
      urlKey: 'company',
      errorMessage: 'Failed to load project options',
    }
  )

  // Resolve filters from URL query parameters on mount / refresh
  useEffect(() => {
    if (!company) {
      setSelectedLocation(null)
      setSelectedProjectType(null)
      setSelectedManager(null)
      return
    }

    if (activeFilters.location_id) {
      projectApi.getUtils({
        company_id: company,
        location: 'true',
        location_search: activeFilters.location_id,
      }).then((res) => {
        const found = res?.location?.results?.find(item => String(item.id) === String(activeFilters.location_id))
        if (found) setSelectedLocation(found)
      }).catch(() => {})
    } else {
      setSelectedLocation(null)
    }

    if (activeFilters.project_type) {
      projectApi.getUtils({
        company_id: company,
        project_types: 'true',
        project_types_search: activeFilters.project_type,
      }).then((res) => {
        const found = res?.project_types?.results?.find(item => String(item.id) === String(activeFilters.project_type))
        if (found) setSelectedProjectType(found)
      }).catch(() => {})
    } else {
      setSelectedProjectType(null)
    }
  }, [company, activeFilters.location_id, activeFilters.project_type])

  useEffect(() => {
    if (!company || !activeFilters.manager_id) {
      setSelectedManager(null)
      return
    }
    projectApi.getUtils({
      company_id: company,
      location_id: activeFilters.location_id || undefined,
      employee: 'true',
      employee_search: activeFilters.manager_id,
    }).then((res) => {
      const found = res?.employees?.results?.find(item => String(item.employee_id) === String(activeFilters.manager_id))
      if (found) setSelectedManager(found)
    }).catch(() => {})
  }, [company, activeFilters.location_id, activeFilters.manager_id])

  const handleLocationChange = (val, opt) => {
    handleFilterChange('location_id', val)
    setSelectedLocation(opt || null)
    handleFilterChange('manager_id', '')
    setSelectedManager(null)
  }

  const handleProjectTypeChange = (val, opt) => {
    handleFilterChange('project_type', val)
    setSelectedProjectType(opt || null)
  }

  const handleManagerChange = (val, opt) => {
    handleFilterChange('manager_id', val)
    setSelectedManager(opt || null)
  }

  const handleResetFilters = () => {
    handleClearFilters()
    setSelectedLocation(null)
    setSelectedProjectType(null)
    setSelectedManager(null)
  }

  const onCompanyChange = (newCompanyId) => {
    handleCompanyChange(newCompanyId)
    setSelectedLocation(null)
    setSelectedProjectType(null)
    setSelectedManager(null)
  }

  // 3. Fetch Paginated List with project_code mapping for row actions compatibility
  const fetchProjectsList = async (companyId, size, pageNum, filters) => {
    return projectApi.get({
      companyId,
      pageSize: size,
      page: pageNum,
      location_id: filters?.location_id || undefined,
      projectType: filters?.project_type || undefined,
      manager_id: filters?.manager_id || undefined,
      search: filters?.search || undefined,
    })
  }

  const {
    dataList: projects,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchProjects,
  } = useFetchList(fetchProjectsList, {
    errorMessage: 'Failed to fetch projects.',
    mapData: (res) => {
      const list = res?.results || []
      return list.map(item => ({
        ...item,
        id: item.project_code, // Map id to project_code for useRecordActions compatibility
      }))
    }
  })

  useEffect(() => {
    if (company && !initLoading) {
      fetchProjects(company, pageNo, pageSize, activeFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchProjects, initLoading])

  // Modals & Row Actions Setup
  const projectModal = useModal()
  const [modalMode, setModalMode] = useState('create')
  const [submitting, setSubmitting] = useState(false)

  const recordActions = useRecordActions({
    modelName: 'Project',
    basePath: '/project-management/project',
    selectedCompany: company,
    deleteApiFn: projectApi.delete,
    historyApiFn: projectApi.getHistory,
    modelHistoryApiFn: projectApi.getHistory,
    recordLabel: (row) => row?.project_name || 'Project',
    onDeleteSuccess: () => {
      refetchUtils()
      fetchProjects(company, pageNo, pageSize, activeFilters)
    },
  })

  // Form Submission for Create/Update Project
  const handleSaveProject = async (data) => {
    setSubmitting(true)
    try {
      if (modalMode === 'create') {
        const res = await projectApi.create(data)
        showToast('Project created successfully.', 'success')
        projectModal.hide()
        if (res && res.project_code) {
          router.push(`/project-management/project/${res.project_code}`)
        } else {
          refetchUtils()
          fetchProjects(company, pageNo, pageSize, activeFilters)
        }
      } else {
        await projectApi.update(recordActions.selectedRecord.project_code, data)
        showToast('Project updated successfully.', 'success')
        projectModal.hide()
        recordActions.setSelectedRecord(null)
        fetchProjects(company, pageNo, pageSize, activeFilters)
      }
    } catch (err) {
      showToast(err.message || 'Failed to save project.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleCreateClick = () => {
    setModalMode('create')
    recordActions.setSelectedRecord(null)
    projectModal.show()
  }

  // Options arrays constructed via useOpt
  const companyOptions = useOpt(companies, 'id', 'company_name')

  const { columns, actions } = useProjectTableConfig({
    onView: recordActions.handleView,
    onHistory: recordActions.recordHistoryModal.show,
    onDelete: recordActions.deleteConfirmModal.show,
  })

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Project Management"
        title="Project"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title="Projects" />
        <Row>
          <Col xl={12}>
            <ProjectFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={onCompanyChange}
              
              fetchLocation={fetchLocation}
              location={activeFilters.location_id || ''}
              selectedLocationName={selectedLocation?.location_name || ''}
              onLocationChange={handleLocationChange}
              
              fetchProjectTypes={fetchProjectTypes}
              projectType={activeFilters.project_type || ''}
              selectedProjectTypeName={selectedProjectType?.type_name || ''}
              onProjectTypeChange={handleProjectTypeChange}
              
              fetchEmployees={fetchEmployees}
              manager={activeFilters.manager_id || ''}
              selectedManagerName={selectedManager ? (selectedManager.employee_full_name ? `${selectedManager.employee_full_name} (${selectedManager.employee_id})` : selectedManager.employee_id) : ''}
              onManagerChange={handleManagerChange}
              
              onResetFilters={handleResetFilters}
              activeFilterCount={activeFilterCount}
              canCreate={can.create}
              canAuditViewModel={can.auditViewModel}
              onCreateProject={handleCreateClick}
              onOpenHistory={recordActions.modelHistoryModal.show}
              utilsLoading={initLoading}
            />

            <SmartTableSection
              data={projects}
              columns={columns}
              actions={actions}
              can={can}
              searchPlaceholder="Search By Name, code, short name..."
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
              emptyText="No projects found."
              selectCompanyText="Select a company to load projects."
            />
          </Col>
        </Row>

        <ProjectModal
          show={projectModal.open}
          mode={modalMode}
          project={recordActions.selectedRecord}
          onHide={() => {
            projectModal.hide()
            recordActions.setSelectedRecord(null)
          }}
          onSave={handleSaveProject}
          submitting={submitting}
          companies={companies}
          preselectedCompany={company}
          utilsLoading={initLoading}
          canCreateProjectType={projectTypeCan.create}
        />

        {/* Global Action Modals (Delete / History / Model History) */}
        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}