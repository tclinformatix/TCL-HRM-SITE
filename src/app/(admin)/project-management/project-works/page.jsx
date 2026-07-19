'use client'

import { useEffect, useState, useMemo, useCallback } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import { useModal } from '@/hooks/useModalView'
import useFetchList from '@/hooks/useFetchList'
import useModuleUtils from '@/hooks/useModuleUtils'
import useModuleFilters from '@/hooks/useModuleFilters'
import useModulePermissions from '@/hooks/useModulePermissions'
import { usePagePermissions } from '@/hooks/usePermissions'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'

// Module-Specific API, Components, and Table Config
import { projectWorkApi } from './utils/projectWorkApi'
import { boqApi } from '../boq-management/utils/boqApi'
import WorkModal from '../project/[projectId]/components/WorkModal'
import ProjectWorksFilters from './components/ProjectWorksFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useProjectWorksTableConfig } from './hooks/useProjectWorksTableConfig'

export default function ProjectWorksPage() {
    const router = useRouter()
    const searchParams = useSearchParams()

    const FEATURE_NAME = 'project-works'
    const { loading: permissionsLoading, can: worksCan } = useModulePermissions(FEATURE_NAME)
    const { permissions: boqItemsPerm } = usePagePermissions('boq-items', ['view'])
    const { permissions: boqMgmtPerm } = usePagePermissions('boq-management', ['create'])

    const can = useMemo(() => ({
        ...worksCan,
        viewBoqItems: boqItemsPerm.view || false,
        createBoq: boqMgmtPerm.create || false,
    }), [worksCan, boqItemsPerm, boqMgmtPerm])

    const [company, setCompany] = useState('')

    // Read project from URL to supply as dependency to lookup fetcher
    const urlProjectCode = searchParams.get('project') || ''

    // 1. Fetch Lookups (Utils)
    const fetchProjectWorkUtils = useCallback(async (companyId, projectCode) => {
        return projectWorkApi.getUtils({
            companyId: companyId || undefined,
            projectCode: projectCode || undefined,
        })
    }, [])

    const {
        initLoading,
        refetch: refetchUtils,
        companies = [],
        project_work_status: rawStatusOptions = {},
        projects = [],
        project_works: parentWorks = [],
    } = useModuleUtils(
        fetchProjectWorkUtils,
        {
            companies: [],
            project_work_status: {},
            projects: {
 default: [],
deps: [company] 
},
            project_works: {
 default: [],
deps: [company, urlProjectCode] 
},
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
        activeFilterCount,
        handleFilterChange,
        handleClearFilters,
        handleCompanyChange,
    } = useModuleFilters({
        selectedCompany: company,
        setSelectedCompany: setCompany,
        filterKeys: ['project', 'parent_work', 'status'],
    })

    // Adapter for useFetchList
    const fetchWorksList = useCallback(async (companyId, size, pageNum, filters) => {
        return projectWorkApi.getAll({
            companyId,
            pageSize: size,
            page: pageNum,
            projectCode: filters?.project || undefined,
            parentWork: filters?.parent_work || undefined,
            status: filters?.status || undefined,
            search: filters?.search || undefined,
        })
    }, [])

    // 3. Fetch Paginated List
    const {
        dataList: works,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList: fetchWorks,
    } = useFetchList(fetchWorksList, {
        errorMessage: 'Failed to fetch project works.',
        mapData: (data) =>
            (data?.results || []).map((item) => ({
                ...item,
                id: item.project_work_id, // Map project_work_id to id for row actions compatibility
            })),
    })

    useEffect(() => {
        if (company && !initLoading) {
            fetchWorks(company, pageNo, pageSize, activeFilters)
        }
    }, [company, pageNo, pageSize, activeFilters, fetchWorks, initLoading])

    // Modals setup
    const workModal = useModal()
    const [selectedRecord, setSelectedRecord] = useState(null)
    const [modalMode, setModalMode] = useState('create')
    const [submitting, setSubmitting] = useState(false)

    const [creatingBoqRowId, setCreatingBoqRowId] = useState(null)

    // Row actions setup
    const recordActions = useRecordActions({
        modelName: 'Project Work',
        basePath: '/project-management/project-works',
        selectedCompany: company,
        deleteApiFn: projectWorkApi.delete,
        historyApiFn: projectWorkApi.getHistory,
        modelHistoryApiFn: projectWorkApi.getHistory,
        recordLabel: (row) => row?.project_work_name || 'Project Work',
        onDeleteSuccess: () => {
            refetchUtils()
            fetchWorks(company, pageNo, pageSize, activeFilters)
        },
    })

    const openCreateModal = () => {
        setSelectedRecord(null)
        setModalMode('create')
        workModal.show()
    }

    const openEditModal = (row) => {
        setSelectedRecord(row)
        setModalMode('edit')
        workModal.show()
    }

    const closeWorkModal = () => {
        workModal.hide()
        setSelectedRecord(null)
    }

    const handleSaveWork = useCallback(async ({ payload }) => {
        setSubmitting(true)
        try {
            if (modalMode === 'create') {
                const res = await projectWorkApi.create(payload)
                showToast('Work created successfully.', 'success')
                closeWorkModal()

                const pCode = res?.project_code || res?.project?.project_code || (typeof res?.project === 'string' ? res.project : payload.project)
                const wId = res?.project_work_id || res?.id
                const wName = res?.project_work_name || payload.project_work_name

                if (res?.boq_header_pk != null) {
                    router.push(`/project-management/boq-management/boq-items/${res.boq_header_pk}?company_id=${company}`)
                } else {
                    try {
                        const createdBoq = await boqApi.create({
                            project: pCode,
                            project_work: wId,
                            title: wName,
                        })
                        router.push(`/project-management/boq-management/boq-items/${createdBoq.id}?company_id=${company}`)
                    } catch {
                        refetchUtils()
                        fetchWorks(company, pageNo, pageSize, activeFilters)
                    }
                }
            } else {
                await projectWorkApi.update(selectedRecord.project_work_id, payload)
                showToast('Work updated successfully.', 'success')
                closeWorkModal()
                refetchUtils()
                fetchWorks(company, pageNo, pageSize, activeFilters)
            }
        } catch (err) {
            showToast(err.message || 'Failed to save work.', 'danger')
        } finally {
            setSubmitting(false)
        }
    }, [modalMode, selectedRecord, company, router, pageSize, pageNo, activeFilters, fetchWorks, refetchUtils])

    // BOQ Handlers
    const handleAutoCreateBoq = useCallback(async (row) => {
        if (creatingBoqRowId) return
        setCreatingBoqRowId(row.project_work_id)
        try {
            const created = await boqApi.create({
                project: row.project_code,
                project_work: row.project_work_id,
                title: row.project_work_name,
            })
            showToast('BOQ Header created successfully.', 'success')
            router.push(`/project-management/boq-management/boq-items/${created.id}?company_id=${company}`)
        } catch (err) {
            showToast(err.message || 'Failed to create BOQ Header.', 'danger')
        } finally {
            setCreatingBoqRowId(null)
        }
    }, [company, router, creatingBoqRowId])

    const handleRowClick = useCallback((row) => {
        if (row.boq_header_pk != null) {
            router.push(`/project-management/boq-management/boq-items/${row.boq_header_pk}?company_id=${company}`)
        } else if (can.createBoq) {
            handleAutoCreateBoq(row)
        }
    }, [company, router, can.createBoq, handleAutoCreateBoq])

    // Table columns & actions hook
    const { columns, actions } = useProjectWorksTableConfig({
        can,
        onView: handleRowClick,
        onEdit: openEditModal,
        onViewBoq: handleRowClick,
        onCreateBoq: handleAutoCreateBoq,
        onDelete: recordActions.deleteConfirmModal.show,
        onHistory: recordActions.recordHistoryModal.show,
        patchUrl,
    })

    // Dropdown options
    const companyOptions = useOpt(companies, 'id', 'company_name')
    const projectOptions = useOpt(projects, 'project_code', (p) => `${p.project_name} (${p.project_code})`)

    const parentWorkOptions = useMemo(() => {
        return parentWorks.map(w => ({
 value: w.project_work_id,
label: `${w.project_work_name} (${w.project_work_id})` 
}))
    }, [parentWorks])

    const statusOptions = useMemo(() => {
        return Object.entries(rawStatusOptions || {}).map(([value, label]) => ({
 value,
label 
}))
    }, [rawStatusOptions])

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || initLoading}
                subName="Project Management"
                title="Project Works"
            >
                <PageTitle title="Project Works" />

                <Row>
                    <Col xl={12}>
                        <ProjectWorksFilters
                            companyOptions={companyOptions}
                            company={company}
                            onCompanyChange={handleCompanyChange}

                            projectOptions={projectOptions}
                            project={activeFilters.project || ''}
                            onProjectChange={(val) => handleFilterChange('project', val)}

                            parentWorkOptions={parentWorkOptions}
                            parentWork={activeFilters.parent_work || ''}
                            onParentWorkChange={(val) => handleFilterChange('parent_work', val)}

                            statusOptions={statusOptions}
                            status={activeFilters.status || ''}
                            onStatusChange={(val) => handleFilterChange('status', val)}

                            activeFilterCount={activeFilterCount}
                            onResetFilters={handleClearFilters}

                            canCreate={can.create}
                            onCreateWork={openCreateModal}
                            canAuditViewModel={can.auditViewModel}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                        />

                        <SmartTableSection
                            data={works}
                            columns={columns}
                            actions={actions}
                            pagination={pagination}
                            tableLoading={tableLoading}
                            activeFilterCount={activeFilterCount}
                            pageSize={pageSize}
                            onPageSizeChange={(size) => patchUrl({
 page_size: String(size),
page: '1' 
})}
                            onPageChange={(p) => patchUrl({ page: String(p) })}
                            company={company}
                            onRowClick={handleRowClick}
                            searchPlaceholder="Search by Project Work name, Project Code..."
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            onClearSearch={() => {
                                setSearchText('')
                                patchUrl({
 search: '',
page: '1' 
})
                            }}
                            emptyText="No project works found."
                            selectCompanyText="Select a company to load project works."
                        />
                    </Col>
                </Row>

                <WorkModal
                    show={workModal.open}
                    mode={modalMode}
                    work={selectedRecord}
                    projectCode={modalMode === 'edit' ? selectedRecord?.project_code : undefined}
                    projectName={modalMode === 'edit' ? selectedRecord?.project_name : undefined}
                    companyId={company || undefined}
                    onHide={closeWorkModal}
                    onSave={handleSaveWork}
                    submitting={submitting}
                />

                {/* Global Action Modals (Delete / History / Model History) */}
                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    )
}
