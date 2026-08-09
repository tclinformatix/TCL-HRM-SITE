'use client'

import React, { useState, useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import { useModal } from '@/hooks/useModalView'
import useFetchList from '@/hooks/useFetchList'
import useCompanyFilter from '@/hooks/useCompanyFilter'
import useModulePermissions from '@/hooks/useModulePermissions'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'


// Module-Specific API, Components, and Table Config
import { projectApi, projectBulkApi } from './utils/projectApi'
import ProjectFilters from './components/ProjectFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useProjectTableConfig } from './hooks/useProjectTableConfig'
import ProjectCreateModal from './components/ProjectCreateModal'
import ProjectEditModal from './components/ProjectEditModal'
import { showToast } from '@/utils/toast'
import BulkUploadModal from '@/components/bulk/BulkUploadModal'
import BulkJobHistoryModal from '@/components/bulk/BulkJobHistoryModal'

export default function ProjectPage() {
  const FEATURE_NAME = 'project'
  const router = useRouter()
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'export',
    'bulk-upload-excel', 'bulk-upload-csv', 'bulk-upload-json',
  ])
  const { can: projectTypeCan } = useModulePermissions('project-types')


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
      pageParam: 'employees_page',
      label: 'Manager',
      valueKey: 'employee_id',
      labelKey: (e) => e.employee_full_name ? `${e.employee_full_name} (${e.employee_id})` : e.employee_id,
    },
  }), [])

  // 2. Fetch companies list & manage active company selection context
  const {
    companies,
    companyId: company,
    loading: initLoading,
    handleCompanyChange,
  } = useCompanyFilter(() => projectApi.getUtils({ static: 'true' }).then((r) => r.companies || []))

  // 3. Setup cascading dropdown filters & standard URL sync (search, page, activeFilters)
  const {
    appliedFilters,
    fields,
    handleFilterChange,
    handleClearFilters,
    searchText,
    setSearchText,
    pageNo,
    pageSize,
    activeFilters,
    activeFilterCount,
    patchUrl,
  } = useDependencyDropdowns(projectApi.getUtils, {
    company: {
      value: company,
      queryParamKey: 'company_id',
    },
    location: dropdownFields.location,
    project_type: dropdownFields.project_type,
    employee: dropdownFields.employee,
  }, {
    defaultPageSize: 20,
  })

  // 4. Fetch Paginated List with project_code mapping for row actions compatibility
  const {
    dataList: projects,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchProjects,
  } = useFetchList(projectApi.get, {
    companyId: company,
    page: pageNo,
    pageSize: pageSize,
    filters: {
      location_id: activeFilters.location_id || undefined,
      projectType: activeFilters.project_type || undefined,
      manager_id: activeFilters.manager_id || undefined,
      search: activeFilters.search || undefined,
    },
    passAsObject: true,
    autoFetch: !initLoading,
    errorMessage: 'Failed to fetch projects.',
    mapData: (res) => (res?.results || []).map(item => ({
      ...item,
      id: item.project_code, // Map id to project_code for useRecordActions compatibility
    }))
  })

  // Modals & Row Actions Setup
  const projectModal = useModal()
  const editProjectModal = useModal()
  const bulkUploadModal = useModal()
  const bulkHistoryModal = useModal()
  const [submitting, setSubmitting] = useState(false)
  const [editingSubmitting, setEditingSubmitting] = useState(false)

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

  // Form Submission for Edit Project
  const handleUpdateProject = async (projectCode, data) => {
    setEditingSubmitting(true)
    try {
      await projectApi.update(projectCode, data)
      showToast('Project updated successfully.', 'success')
      editProjectModal.hide()
      fetchProjects(company, pageNo, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to update project.', 'danger')
    } finally {
      setEditingSubmitting(false)
    }
  }

  const handleCreateClick = () => {
    recordActions.setSelectedRecord(null)
    projectModal.show()
  }

  const handleEditClick = (row) => {
    recordActions.setSelectedRecord(row)
    editProjectModal.show()
  }

  const handleWorksClick = (row) => {
    const compId = row?.company?.id || row?.company || company
    const projectCode = row?.project_code
    router.push(`/project-management/project-works?company_id=${compId}&project=${projectCode}`)
  }

  const { columns, actions } = useProjectTableConfig({
    onView: recordActions.handleView,
    onEdit: handleEditClick,
    onHistory: recordActions.recordHistoryModal.show,
    onDelete: recordActions.deleteConfirmModal.show,
    onWorksClick: handleWorksClick,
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
              onCompanyChange={handleCompanyChange}
              fields={fields}
              onFilterChange={handleFilterChange}
              onResetFilters={handleClearFilters}
              activeFilterCount={activeFilterCount}
              appliedFilters={appliedFilters}
              canCreate={can.create}
              canAuditViewModel={can.auditViewModel}
              onCreateProject={handleCreateClick}
              onOpenHistory={recordActions.modelHistoryModal.show}
              utilsLoading={initLoading}
              can={can}
              onBulkUpload={bulkUploadModal.show}
              onBulkHistory={bulkHistoryModal.show}
              canExport={can.export}
              exportFilters={{
                location: activeFilters.location_id || undefined,
                project_type: activeFilters.project_type || undefined,
                manager: activeFilters.manager_id || undefined,
                search: activeFilters.search || undefined,
              }}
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

        {editProjectModal.open && (
          <ProjectEditModal
            show={editProjectModal.open}
            onHide={editProjectModal.hide}
            onSave={handleUpdateProject}
            submitting={editingSubmitting}
            project={recordActions.selectedRecord}
          />
        )}

        <BulkUploadModal
          show={bulkUploadModal.open}
          onHide={bulkUploadModal.hide}
          api={projectBulkApi}
          company={company}
          title="Bulk Upload Projects"
          onCompleted={() => fetchProjects(company, pageNo, pageSize, activeFilters)}
        />

        <BulkJobHistoryModal
          show={bulkHistoryModal.open}
          onHide={bulkHistoryModal.hide}
          api={projectBulkApi}
          company={company}
          title="Project Bulk Upload History"
        />

        {/* Global Action Modals (Delete / History / Model History) */}
        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}