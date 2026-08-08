'use client'

import { useEffect, useState, useMemo, useCallback } from 'react'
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
import { showToast } from '@/utils/toast'

// Module-Specific API, Components, and Table Config
import { boqApi, boqHeaderBulkApi } from './utils/boqApi'
import BoqModal from './components/BoqModal'
import BoqFilters from './components/BoqFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useBoqTableConfig } from './hooks/useBoqTableConfig'
import BulkUploadModal from '@/components/bulk/BulkUploadModal'
import BulkJobHistoryModal from '@/components/bulk/BulkJobHistoryModal'

export default function BoqManagementPage() {
    const router = useRouter()

    const FEATURE_NAME = 'boq-management'
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'export',
        'bulk-upload-excel', 'bulk-upload-csv', 'bulk-upload-json',
    ])
    const [company, setCompany] = useState('')

    // 1. Fetch Lookups (Utils)
    const fetchBoqUtils = useCallback(async (companyId) => {
        return boqApi.getUtils({ companyId: companyId || undefined })
    }, [])

    const {
        initLoading,
        refetch: refetchUtils,
        companies = [],
        boq_header_statuses: rawStatuses = [],
        projects = [],
    } = useModuleUtils(
        fetchBoqUtils,
        {
            companies: [],
            boq_header_statuses: [],
            projects: { default: [], deps: [company] },
        },
        { companyId: company, setCompanyId: setCompany }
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
        filterKeys: ['project', 'status'],
    })

    // Adapter for useFetchList
    const fetchBoqList = useCallback(async (companyId, size, pageNum, filters) => {
        return boqApi.get({
            companyId,
            pageSize: size,
            page: pageNum,
            projectCode: filters?.project || undefined,
            status: filters?.status || undefined,
            search: filters?.search || undefined,
        })
    }, [])

    // 3. Fetch Paginated List
    const {
        dataList: boqHeaders,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList: fetchBoqs,
    } = useFetchList(fetchBoqList, {
        errorMessage: 'Failed to fetch BOQ headers.',
        mapData: (data) =>
            (data?.results || []).map((item) => ({
                ...item,
                id: item.id,
            })),
    })

    useEffect(() => {
        if (company && !initLoading) {
            fetchBoqs(company, pageNo, pageSize, activeFilters)
        }
    }, [company, pageNo, pageSize, activeFilters, fetchBoqs, initLoading])

    // Modals setup
    const boqModal = useModal()
    const bulkUploadModal = useModal()
    const bulkHistoryModal = useModal()
    const [selectedRecord, setSelectedRecord] = useState(null)
    const [modalMode, setModalMode] = useState('create')
    const [submitting, setSubmitting] = useState(false)

    // Row actions setup
    const recordActions = useRecordActions({
        modelName: 'BOQ Header',
        basePath: '/project-management/boq-management',
        selectedCompany: company,
        deleteApiFn: boqApi.delete,
        historyApiFn: boqApi.getHistory,
        modelHistoryApiFn: boqApi.getHistory,
        recordLabel: (row) => row?.title || 'BOQ Header',
        onDeleteSuccess: () => {
            refetchUtils()
            fetchBoqs(company, pageSize, pageNo, activeFilters)
        },
    })

    const openCreateModal = () => {
        setSelectedRecord(null)
        setModalMode('create')
        boqModal.show()
    }

    const handleSaveBoq = useCallback(async (data) => {
        setSubmitting(true)
        try {
            if (modalMode === 'create') {
                await boqApi.create(data)
                showToast('BOQ Header created successfully.', 'success')
            } else {
                await boqApi.update(selectedRecord.id, data)
                showToast('BOQ Header updated successfully.', 'success')
            }
            boqModal.hide()
            setSelectedRecord(null)
            refetchUtils()
            fetchBoqs(company, pageSize, pageNo, activeFilters)
        } catch (err) {
            showToast(err.message || 'Failed to save BOQ Header.', 'danger')
        } finally {
            setSubmitting(false)
        }
    }, [modalMode, selectedRecord, company, pageSize, pageNo, activeFilters, fetchBoqs, refetchUtils, boqModal])

    // Table columns & actions hook
    const { columns, actions } = useBoqTableConfig({
        onView: (row) => router.push(`/project-management/boq-management/boq-items/${row.id}?company_id=${company}`),
        onDelete: recordActions.deleteConfirmModal.show,
        onHistory: recordActions.recordHistoryModal.show,
    })

    // Dropdown options
    const companyOptions = useOpt(companies, 'id', 'company_name')
    const projectOptions = useOpt(projects, 'project_code', 'project_name')
    const statusOptions = useMemo(() => {
        return (rawStatuses || []).map((s) => ({
            value: s,
            label: s.charAt(0).toUpperCase() + s.slice(1),
        }))
    }, [rawStatuses])

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || initLoading}
                subName="Project Management"
                title="BOQ Management"
            >
                <PageTitle title="Bill Of Quotation (BOQ) Management" />

                <Row>
                    <Col xl={12}>
                        <BoqFilters
                            companyOptions={companyOptions}
                            company={company}
                            onCompanyChange={handleCompanyChange}

                            projectOptions={projectOptions}
                            project={activeFilters.project || ''}
                            onProjectChange={(val) => handleFilterChange('project', val)}

                            statusOptions={statusOptions}
                            status={activeFilters.status || ''}
                            onStatusChange={(val) => handleFilterChange('status', val)}

                            onResetFilters={handleClearFilters}
                            activeFilterCount={activeFilterCount}

                            canCreate={can.create}
                            canAuditViewModel={can.auditViewModel}
                            onCreateBoqHeader={openCreateModal}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                            utilsLoading={initLoading}
                            can={can}
                            onBulkUpload={bulkUploadModal.show}
                            onBulkHistory={bulkHistoryModal.show}
                            canExport={can.export}
                            exportFilters={{
                                project_code: activeFilters.project || undefined,
                                status: activeFilters.status || undefined,
                            }}
                        />

                        <SmartTableSection
                            data={boqHeaders}
                            columns={columns}
                            actions={actions}
                            can={can}
                            pagination={pagination}
                            tableLoading={tableLoading}
                            activeFilterCount={activeFilterCount}
                            pageSize={pageSize}
                            onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
                            onPageChange={(p) => patchUrl({ page: String(p) })}
                            company={company}
                            onRowClick={(row) => router.push(`/project-management/boq-management/boq-items/${row.id}?company_id=${company}`)}
                            searchPlaceholder="Search by Title..."
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            onClearSearch={() => {
                                setSearchText('')
                                patchUrl({ search: '', page: '1' })
                            }}
                            emptyText="No BOQ headers found."
                            selectCompanyText="Select a company to load BOQ headers."
                        />
                    </Col>
                </Row>

                <BoqModal
                    show={boqModal.open}
                    mode={modalMode}
                    item={selectedRecord}
                    onHide={() => {
                        boqModal.hide()
                        setSelectedRecord(null)
                    }}
                    onSave={handleSaveBoq}
                    submitting={submitting}
                    preselectedCompany={company}
                    statuses={rawStatuses}
                />

                <BulkUploadModal
                    show={bulkUploadModal.open}
                    onHide={bulkUploadModal.hide}
                    api={boqHeaderBulkApi}
                    company={company}
                    title="Bulk Upload BOQ Headers"
                    onCompleted={() => {
                        refetchUtils()
                        fetchBoqs(company, pageNo, pageSize, activeFilters)
                    }}
                />

                <BulkJobHistoryModal
                    show={bulkHistoryModal.open}
                    onHide={bulkHistoryModal.hide}
                    api={boqHeaderBulkApi}
                    company={company}
                    title="BOQ Header Bulk Upload History"
                />

                {/* Global Action Modals (Delete / History / Model History) */}
                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    )
}
