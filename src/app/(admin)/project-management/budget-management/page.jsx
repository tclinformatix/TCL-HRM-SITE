'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { Col, Row } from 'react-bootstrap'
import PageTitle from '@/components/ui/PageTitle'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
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
import { boqBudgetingApi } from './utils/budgetApi'
import BudgetingModal from './components/BudgetingModal'
import BudgetFilters from './components/BudgetFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useBudgetTableConfig } from './hooks/useBudgetTableConfig'

const FEATURE_NAME = 'budget-management'

const BudgetingPage = () => {
    const router = useRouter()

    const { loading: permissionsLoading, can: uiPermissions } = useModulePermissions(FEATURE_NAME, [
        'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'export',
    ])

    const [company, setCompany] = useState('')

    // Adapter for useModuleUtils
    const fetchBudgetUtils = useCallback(async (companyId) => {
        const response = await boqBudgetingApi.getUtils({ companyId })
        return response
    }, [])

    const {
        initLoading,
        companies = [],
        projects = [],
        status: rawStatuses = [],
    } = useModuleUtils(
        fetchBudgetUtils,
        {
            companies: [],
            projects: { default: [], deps: [company] },
            status: [],
        },
        {
            companyId: company,
            setCompanyId: setCompany,
            urlKey: 'company',
            errorMessage: 'Failed to load options',
        }
    )

    const statuses = useMemo(() => (rawStatuses || []).map((s) => s.toLowerCase()), [rawStatuses])

    // Filters setup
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
        defaultPageSize: 10,
    })

    // Adapter for useFetchList
    const fetchBudgetList = useCallback(async (companyId, size, pageNum, filters) => {
        return boqBudgetingApi.get({
            companyId,
            pageSize: size,
            page: pageNum,
            projectCode: filters?.project || undefined,
            status: filters?.status || undefined,
            search: filters?.search || undefined,
        })
    }, [])

    const {
        dataList: budgetingHeaders,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList: fetchHeaders,
    } = useFetchList(fetchBudgetList, {
        errorMessage: 'Failed to fetch budgeting headers.',
    })

    useEffect(() => {
        if (company && !initLoading) {
            fetchHeaders(company, pageNo, pageSize, activeFilters)
        }
    }, [company, pageNo, pageSize, activeFilters, fetchHeaders, initLoading])

    // Modals setup
    const budgetingModal = useModal()
    const [selectedRecord, setSelectedRecord] = useState(null)
    const [modalMode, setModalMode] = useState('create')
    const [submitting, setSubmitting] = useState(false)

    // Row actions setup
    const recordActions = useRecordActions({
        modelName: 'Budgeting Header',
        basePath: '/project-management/budget-management',
        selectedCompany: company,
        deleteApiFn: boqBudgetingApi.delete,
        historyApiFn: boqBudgetingApi.getHistory,
        modelHistoryApiFn: boqBudgetingApi.getHistory,
        recordLabel: (row) => row?.title || 'Budgeting Header',
        onDeleteSuccess: () => {
            fetchHeaders(company, pageNo, pageSize, activeFilters)
        },
    })

    const handleSave = useCallback(async (data) => {
        setSubmitting(true)
        try {
            if (modalMode === 'create') {
                const created = await boqBudgetingApi.create(data)
                showToast('Budgeting header created successfully.', 'success')
                budgetingModal.hide()
                setSelectedRecord(null)
                router.push(`/project-management/budget-management/budget-items/${created.id}?company_id=${company}`)
            } else {
                await boqBudgetingApi.update(selectedRecord.id, data)
                showToast('Budgeting header updated successfully.', 'success')
                budgetingModal.hide()
                setSelectedRecord(null)
                fetchHeaders(company, pageNo, pageSize, activeFilters)
            }
        } catch (err) {
            showToast(err.message || 'Failed to save budgeting header.', 'danger')
        } finally {
            setSubmitting(false)
        }
    }, [modalMode, selectedRecord, company, pageNo, pageSize, activeFilters, budgetingModal, fetchHeaders, router])

    const openCreateModal = () => {
        setSelectedRecord(null)
        setModalMode('create')
        budgetingModal.show()
    }

    const openEditModal = (row) => {
        setSelectedRecord(row)
        setModalMode('edit')
        budgetingModal.show()
    }

    const handleRowClick = useCallback((row) => {
        router.push(`/project-management/budget-management/budget-items/${row.id}?company_id=${company}`)
    }, [company, router])

    // Table config
    const { columns, actions } = useBudgetTableConfig({
        uiPermissions,
        selectedCompanyId: company,
        onEdit: openEditModal,
        onDelete: recordActions.deleteConfirmModal.show,
        onHistory: recordActions.recordHistoryModal.show,
        router,
    })

    // Dropdown options
    const companyOptions = useOpt(companies, 'id', 'company_name')
    const projectOptions = useOpt(projects, 'project_code', 'project_name')
    const statusOptions = useOpt(statuses, (s) => s, (s) => s.charAt(0).toUpperCase() + s.slice(1))

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || initLoading}
                subName="Project Management"
                title="Budget Management"
            >
                <PageTitle title="Budget Management" />

                <Row>
                    <Col xl={12}>
                        <BudgetFilters
                            companyOptions={companyOptions}
                            company={company}
                            onCompanyChange={handleCompanyChange}

                            projectOptions={projectOptions}
                            project={activeFilters.project || ''}
                            onProjectChange={(val) => handleFilterChange('project', val)}

                            statusOptions={statusOptions}
                            status={activeFilters.status || ''}
                            onStatusChange={(val) => handleFilterChange('status', val)}

                            onClearFilters={handleClearFilters}
                            activeFilterCount={activeFilterCount}

                            canCreate={uiPermissions.create}
                            canAuditViewModel={uiPermissions.auditViewModel}
                            onCreateClick={openCreateModal}
                            onHistoryClick={recordActions.modelHistoryModal.show}
                            utilsLoading={initLoading}
                            canExport={uiPermissions.export}
                            exportFilters={{
                                project_code: activeFilters.project || undefined,
                                status: activeFilters.status || undefined,
                            }}
                        />

                        <SmartTableSection
                            title="Budgeting Headers"
                            titleIcon="solar:clipboard-list-broken"
                            company={company}
                            data={budgetingHeaders}
                            columns={columns}
                            actions={actions}
                            pagination={pagination}
                            tableLoading={tableLoading}
                            searchPlaceholder="Search by BOQ Header Code, Title, Project Code..."
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            onPageChange={(p) => patchUrl({ page: String(p) })}
                            pageSize={pageSize}
                            onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
                            onRowClick={handleRowClick}
                            emptyText="No budgeting headers found."
                            selectCompanyText="Select a company to view budgeting headers."
                        />
                    </Col>
                </Row>

                <BudgetingModal
                    show={budgetingModal.open}
                    mode={modalMode}
                    item={selectedRecord}
                    onHide={() => {
                        budgetingModal.hide()
                        setSelectedRecord(null)
                    }}
                    onSave={handleSave}
                    submitting={submitting}
                    preselectedCompany={company}
                />

                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    )
}

export default BudgetingPage
