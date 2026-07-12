'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Col, Row } from 'react-bootstrap'
import PageTitle from '@/components/ui/PageTitle'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import { useBulkPagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import useFetchList from '@/hooks/useFetchList'
import useModuleUtils from '@/hooks/useModuleUtils'
import useModuleFilters from '@/hooks/useModuleFilters'
import useModulePermissions from '@/hooks/useModulePermissions'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'

// Module-Specific API, Components, and Table Config
import { boqLineItemApi, boqBudgetingApi } from './utils/boqItemApi'
import BoqItemAllModal from './components/BoqItemAllModal'
import BoqItemFilters from './components/BoqItemFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useBoqItemTableConfig } from './hooks/useBoqItemTableConfig'

export default function BoqItemsAllPage() {
    const router = useRouter()
    const searchParams = useSearchParams()

    const FEATURE_NAME = 'boq-items'
    const { loading: permissionsLoading, can: uiPermissions } = useModulePermissions(FEATURE_NAME, [
        'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'export',
    ])

    // Feature permissions for inline create
    const { hasPermission: hasFeaturePermission } = useBulkPagePermissions({
        'work-breakdown': ['create'],
        'work-type':      ['create'],
    })
    const canCreateWorkBreakdown = hasFeaturePermission('work-breakdown', 'create')
    const canCreateWorkType      = hasFeaturePermission('work-type',      'create')

    const [company, setCompany] = useState('')

    // Read project from URL to supply as dependency to lookup fetcher
    const urlProjectCode = searchParams.get('project') || ''

    // 1. Fetch Lookups (Utils)
    const fetchBoqItemUtils = useCallback(async (companyId, projectCode) => {
        return boqLineItemApi.getUtils({
            companyId: companyId || undefined,
            projectCode: projectCode || undefined,
        })
    }, [])

    const {
        initLoading,
        refetch: refetchUtils,
        companies = [],
        projects = [],
        boq_headers: filterBoqHeaders = [],
        work_breakdowns: workBreakdowns = [],
        units = [],
        work_types: workTypes = [],
    } = useModuleUtils(
        fetchBoqItemUtils,
        {
            companies: [],
            projects: {
 default: [],
deps: [company] 
},
            boq_headers: {
 default: [],
deps: [company, urlProjectCode] 
},
            work_breakdowns: {
 default: [],
deps: [company] 
},
            units: {
 default: [],
deps: [company] 
},
            work_types: {
 default: [],
deps: [company] 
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
        filterKeys: ['project', 'boq_header', 'work_breakdown'],
    })

    // Adapter for useFetchList
    const fetchBoqItemsList = useCallback(async (companyId, size, pageNum, filters) => {
        return boqLineItemApi.getAllCompany({
            companyId,
            pageSize: size,
            page: pageNum,
            projectCode: filters?.project || undefined,
            boqHeaderCode: filters?.boq_header || undefined,
            workBreakdownId: filters?.work_breakdown || undefined,
            search: filters?.search || undefined,
        })
    }, [])

    // 3. Fetch Paginated List
    const {
        dataList: items,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList: fetchItems,
    } = useFetchList(fetchBoqItemsList, {
        errorMessage: 'Failed to fetch BOQ items.',
        mapData: (data) =>
            (data?.results || []).map((item) => ({
                ...item,
                id: item.id,
            })),
    })

    useEffect(() => {
        if (company && !initLoading) {
            fetchItems(company, pageNo, pageSize, activeFilters)
        }
    }, [company, pageNo, pageSize, activeFilters, fetchItems, initLoading])

    // Modals setup
    const itemModal = useModal()
    const [selectedRecord, setSelectedRecord] = useState(null)
    const [modalMode, setModalMode] = useState('create')
    const [submitting, setSubmitting] = useState(false)
    const [itemLoading, setItemLoading] = useState(false)

    // Row actions setup
    const recordActions = useRecordActions({
        modelName: 'BOQ Item',
        basePath: '/project-management/boq-management/boq-items',
        selectedCompany: company,
        deleteApiFn: boqLineItemApi.delete,
        historyApiFn: boqLineItemApi.getHistory,
        modelHistoryApiFn: boqLineItemApi.getHistory,
        recordLabel: (row) => row?.work_breakdown_name || 'BOQ Item',
        onDeleteSuccess: () => {
            refetchUtils()
            fetchItems(company, pageNo, pageSize, activeFilters)
        },
    })

    // Auto-create Budgeting Header from a BOQ item
    const [creatingBudgetRowId, setCreatingBudgetRowId] = useState(null)

    const handleAutoCreateBudget = useCallback(async (row) => {
        if (creatingBudgetRowId) return
        setCreatingBudgetRowId(row.id)
        try {
            const created = await boqBudgetingApi.create({
                boq_header_line: String(row.id),
                title: row.item_name || row.code || '',
                vat: 0,
            })
            showToast('Budgeting header created successfully.', 'success')
            router.push(`/project-management/budget-management/budget-items/${created.id}?company_id=${company}&from=boq-items`)
        } catch (err) {
            showToast(err.message || 'Failed to create budgeting header.', 'danger')
        } finally {
            setCreatingBudgetRowId(null)
        }
    }, [company, router, creatingBudgetRowId])

    const [exportingRowId, setExportingRowId] = useState(null)

    const handleExportPdf = useCallback(async (row) => {
        if (exportingRowId) return
        setExportingRowId(row.id)
        try {
            const blob = await boqLineItemApi.exportPdf(row.id)
            const url = window.URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = url
            a.download = `BOQ_Item_Statement_${row.code || row.id}.pdf`
            document.body.appendChild(a)
            a.click()
            window.URL.revokeObjectURL(url)
            document.body.removeChild(a)
        } catch (err) {
            showToast(err.message || 'Failed to export PDF.', 'danger')
        } finally {
            setExportingRowId(null)
        }
    }, [exportingRowId])

    const openCreateModal = () => {
        setSelectedRecord(null)
        setModalMode('create')
        itemModal.show()
    }

    const openEditModal = async (row) => {
        setItemLoading(true)
        try {
            const full = await boqLineItemApi.getById(row.id)
            setSelectedRecord(full)
            setModalMode('edit')
            itemModal.show()
        } catch (err) {
            showToast(err.message || 'Failed to load item details.', 'danger')
        } finally {
            setItemLoading(false)
        }
    }

    const closeItemModal = () => {
        itemModal.hide()
        setSelectedRecord(null)
    }

    const handleSave = useCallback(async (payload) => {
        setSubmitting(true)
        try {
            if (modalMode === 'create') {
                await boqLineItemApi.create(payload)
                showToast('BOQ item created successfully.', 'success')
            } else {
                await boqLineItemApi.update(selectedRecord.id, payload)
                showToast('BOQ item updated successfully.', 'success')
            }
            closeItemModal()
            fetchItems(company, pageNo, pageSize, activeFilters)
        } catch (err) {
            showToast(err.message || 'Failed to save BOQ item.', 'danger')
        } finally {
            setSubmitting(false)
        }
    }, [modalMode, selectedRecord, company, pageSize, pageNo, activeFilters, fetchItems])

    const handleRowClick = useCallback((row) => {
        if (row.boq_budgeting_header_pk) {
            router.push(`/project-management/budget-management/budget-items/${row.boq_budgeting_header_pk}?company_id=${company}&from=boq-items`)
        } else {
            handleAutoCreateBudget(row)
        }
    }, [company, router, handleAutoCreateBudget])

    // Table columns & actions hook
    const { columns, actions } = useBoqItemTableConfig({
        uiPermissions,
        selectedCompanyId: company,
        onEdit: openEditModal,
        onBudget: (row) => router.push(`/project-management/budget-management/budget-items/${row.boq_budgeting_header_pk}?company_id=${company}&from=boq-items`),
        onCreateBudget: handleAutoCreateBudget,
        onDelete: recordActions.deleteConfirmModal.show,
        onHistory: recordActions.recordHistoryModal.show,
        onExportPdf: handleExportPdf,
        exportingRowId,
        router,
    })

    // Refresh item utils on demand (after inline WB/WT creates)
    const refreshItemUtils = useCallback(async () => {
        if (!company) return
        try {
            await boqLineItemApi.getUtils({ companyId: company })
            // Set values inside internal hook cache/state if necessary
            refetchUtils()
        } catch (err) {
            showToast(err.message || 'Failed to refresh utils.', 'danger')
        }
    }, [company, refetchUtils])

    // Dropdown options
    const companyOptions = useOpt(companies, 'id', 'company_name')
    const projectOptions = useOpt(projects, 'code', (p) => `${p.name} (${p.code})`)
    const boqHeaderOptions = useOpt(filterBoqHeaders, 'code', (bh) => bh.code + (bh.title ? ` Ã¢â‚¬â€ ${bh.title}` : ''))
    const workBreakdownOptions = useOpt(workBreakdowns, (wb) => String(wb.pk), (wb) => `${wb.name} (${wb.code})`)

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || initLoading}
                subName="BOQ Management"
                title="BOQ Items"
            >
                <PageTitle title="Bill Of Quotation (BOQ) Items" />

                <Row>
                    <Col xl={12}>
                        <BoqItemFilters
                            companyOptions={companyOptions}
                            company={company}
                            onCompanyChange={handleCompanyChange}

                            projectOptions={projectOptions}
                            project={activeFilters.project || ''}
                            onProjectChange={(val) => handleFilterChange('project', val)}

                            boqHeaderOptions={boqHeaderOptions}
                            boqHeader={activeFilters.boq_header || ''}
                            onBoqHeaderChange={(val) => handleFilterChange('boq_header', val)}

                            workBreakdownOptions={workBreakdownOptions}
                            workBreakdown={activeFilters.work_breakdown || ''}
                            onWorkBreakdownChange={(val) => handleFilterChange('work_breakdown', val)}

                            onClearFilters={handleClearFilters}
                            activeFilterCount={activeFilterCount}

                            canCreate={uiPermissions.create}
                            canAuditViewModel={uiPermissions.auditViewModel}
                            onCreateClick={openCreateModal}
                            onHistoryClick={recordActions.modelHistoryModal.show}
                            utilsLoading={initLoading}
                        />

                        <SmartTableSection
                            title="BOQ Items"
                            titleIcon="solar:clipboard-list-broken"
                            company={company}
                            data={items}
                            columns={columns}
                            actions={actions}
                            pagination={pagination}
                            tableLoading={tableLoading || itemLoading}
                            searchPlaceholder="Search by Code, Item, Unit name and symbol..."
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            onPageChange={(p) => patchUrl({ page: String(p) })}
                            pageSize={pageSize}
                            onPageSizeChange={(size) => patchUrl({
 page_size: String(size),
page: '1' 
})}
                            onRowClick={handleRowClick}
                            emptyText="No BOQ items found."
                            selectCompanyText="Select a company to view BOQ items."
                        />
                    </Col>
                </Row>

                <BoqItemAllModal
                    show={itemModal.open}
                    mode={modalMode}
                    item={selectedRecord}
                    onHide={closeItemModal}
                    onSave={handleSave}
                    submitting={submitting}
                    workBreakdowns={workBreakdowns}
                    units={units}
                    projects={projects}
                    companyId={company}
                    initialProjectCode={activeFilters.project}
                    initialBoqHeaderPk={
                        filterBoqHeaders.find(bh => bh.code === activeFilters.boq_header)?.pk ?? ''
                    }
                    workTypes={workTypes}
                    canCreateWorkBreakdown={canCreateWorkBreakdown}
                    canCreateWorkType={canCreateWorkType}
                    onRefreshUtils={refreshItemUtils}
                />

                {/* Global Action Modals (Delete / History / Model History) */}
                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    )
}
