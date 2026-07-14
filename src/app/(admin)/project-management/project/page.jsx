'use client'

import React, { useState, useEffect, useMemo } from 'react'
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
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'


// Module-Specific API, Components, and Table Config
import { projectApi } from './utils/projectApi'
import ProjectFilters from './components/ProjectFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useProjectTableConfig } from './hooks/useProjectTableConfig'
import ProjectCreateModal from './components/ProjectCreateModal'
import { showToast } from '@/utils/toast'

export default function ProjectPage() {
  const FEATURE_NAME = 'project'
  const router = useRouter()
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME)
  const { can: projectTypeCan } = useModulePermissions('project-types')
  const [company, setCompany] = useState('')


  // 1. Declare the dependency schema statically (without dynamic state values)
  const dropdownFields = useMemo(() => ({
    location: {
      dependsOn: 'company',
      apiKey: 'location',
      queryParamKey: 'location_id',
      searchParam: 'location_search',
      pageParam: 'location_page',
      label: 'Location',
      valueKey: 'id',
      labelKey: 'location_name',
    },
    project_type: {
      dependsOn: 'company',
      apiKey: 'project_types',
      queryParamKey: 'project_type',
      responseKey: 'project_types',
      searchParam: 'project_types_search',
      pageParam: 'project_types_page',
      label: 'Project Type',
      valueKey: 'id',
      labelKey: 'type_name',
    },
    employee: {
      dependsOn: 'location',
      apiKey: 'employee',
      queryParamKey: 'manager_id',
      responseKey: 'employees',
      searchParam: 'employee_search',
      pageParam: 'employee_page',
      label: 'Manager',
      valueKey: 'employee_id',
      labelKey: (e) => e.employee_full_name ? `${e.employee_full_name} (${e.employee_id})` : e.employee_id,
    },
  }), [])

  // Derive filterKeys dynamically from the fields schema
  const filterKeys = useMemo(() => {
    return Object.values(dropdownFields)
      .map((field) => field.queryParamKey)
      .filter(Boolean);
  }, [dropdownFields])

  // 2. Sync Filters and Pagination with URL
  const {
    pageNo,
    pageSize,
    searchText,
    setSearchText,
    patchUrl,
    activeFilters,
    activeFilterCount,
    handleClearFilters,
    handleCompanyChange,
  } = useModuleFilters({
    selectedCompany: company,
    setSelectedCompany: setCompany,
    filterKeys,
  })

  const {
    initLoading,
    companies = [],
  } = useModuleUtils(
    projectApi.getUtils,
    {
      companies: [],
    },
    {
      companyId: company,
      setCompanyId: setCompany,
      useParamsObject: true,
      urlKey: 'company',
      errorMessage: 'Failed to load project options',
    }
  )

  const selectedLocationId = activeFilters.location_id

  const {
    appliedFilters,
    getDependentKeysToClear,
    fields,
  } = useDependencyDropdowns(projectApi.getUtils, {
    company: {
      value: company,
      queryParamKey: 'company_id',
    },
    location: {
      ...dropdownFields.location,
      value: selectedLocationId,
    },
    project_type: {
      ...dropdownFields.project_type,
      value: activeFilters.project_type,
    },
    employee: {
      ...dropdownFields.employee,
      value: activeFilters.manager_id,
    },
  })

  const handleFilterUpdate = (key, val) => {
    const patch = {
      [key]: val,
      page: '1',
    };
    getDependentKeysToClear(key).forEach((descKey) => {
      patch[descKey] = '';
    });
    patchUrl(patch);
  }



  const onCompanyChange = (newCompanyId) => {
    const targetCompanyId = newCompanyId || (companies[0]?.id ? String(companies[0].id) : '')
    handleCompanyChange(targetCompanyId)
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
      fetchProjects(company, pageNo, pageSize, activeFilters)
    },
  })

  // Form Submission for Create Project
  const handleSaveProject = async (data) => {
    setSubmitting(true)
    try {
      const res = await projectApi.create(data)
      showToast('Project created successfully.', 'success')
      projectModal.hide()
      if (res && res.project_code) {
        router.push(`/project-management/project/${res.project_code}`)
      } else {
        fetchProjects(company, pageNo, pageSize, activeFilters)
      }
    } catch (err) {
      showToast(err.message || 'Failed to create project.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleCreateClick = () => {
    recordActions.setSelectedRecord(null)
    projectModal.show()
  }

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
              companyOptions={companies}
              company={company}
              onCompanyChange={onCompanyChange}
              fields={fields}
              onFilterChange={handleFilterUpdate}
              onResetFilters={handleClearFilters}
              activeFilterCount={activeFilterCount}
              appliedFilters={appliedFilters}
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

        {projectModal.open && (
          <ProjectCreateModal
            show={projectModal.open}
            onHide={projectModal.hide}
            onSave={handleSaveProject}
            submitting={submitting}
            companyId={company}
            canCreateProjectType={projectTypeCan.create}
          />
        )}

        {/* Global Action Modals (Delete / History / Model History) */}
        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}