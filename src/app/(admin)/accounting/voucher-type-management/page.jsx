'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import { useModal } from '@/hooks/useModalView'
import { useModulePermissions } from '@/hooks/useModulePermissions'
import useModuleUtils from '@/hooks/useModuleUtils'
import useModuleFilters from '@/hooks/useModuleFilters'
import useFetchList from '@/hooks/useFetchList'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import BackToSetupLink from '../accounting-configuration/shared/BackToSetupLink'

import { voucherTypeApi, utilsApi } from './utils/voucherTypeApi'
import VoucherTypeFilters from './components/VoucherTypeFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useVoucherTypeTableConfig } from './hooks/useVoucherTypeTableConfig'
import JournalModal from './modals/JournalModal'

const FEATURE_NAME = 'voucher-type-management'

const JournalTypeManagementPage = () => {
    const router = useRouter()

    // 1. Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'
    ])

    // 2. Utils Loader
    const [company, setCompany] = useState('')

    const fetchJournalUtils = useCallback(async () => {
        const response = await utilsApi.getJournalUtils()
        if (response && Array.isArray(response.companies)) {
            response.companies = response.companies.flat()
        }
        return response
    }, [])

    const {
        initLoading,
        companies = [],
        journal_categories: journalCategories = ['General', 'Sales', 'Purchase', 'Cash', 'Bank', 'Payroll'],
    } = useModuleUtils(
        fetchJournalUtils,
        {
            companies: [],
            journal_categories: ['General', 'Sales', 'Purchase', 'Cash', 'Bank', 'Payroll'],
        },
        {
            companyId: company,
            setCompanyId: setCompany,
            urlKey: 'company',
            errorMessage: 'Failed to load Voucher Type options',
        }
    )

    // Options mapping
    const companyOptions = useOpt(companies, 'id', 'company_name')

    // 3. Filters setup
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
        filterKeys: [],
        defaultPageSize: 20,
        urlCompanyKey: 'company',
    })

    // 4. Fetch Paginated List
    const fetchVoucherTypes = useCallback(async (companyId, size, pageNum) => {
        return voucherTypeApi.getAll(companyId, size, pageNum)
    }, [])

    const {
        dataList: itemsList,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList: fetchItems,
    } = useFetchList(fetchVoucherTypes, {
        errorMessage: 'Failed to fetch voucher types.',
    })

    useEffect(() => {
        if (company && !initLoading) {
            fetchItems(company, pageNo, pageSize)
        }
    }, [company, pageNo, pageSize, fetchItems, initLoading])

    // Modals & Record Actions Setup
    const journalModal = useModal()
    const [modalMode, setModalMode] = useState('create')
    const [modalError, setModalError] = useState('')
    const [submitting, setSubmitting] = useState(false)

    const recordActions = useRecordActions({
        modelName: 'Voucher Type',
        selectedCompany: company,
        urlCompanyKey: 'company',
        deleteApiFn: voucherTypeApi.delete,
        historyApiFn: voucherTypeApi.getHistory,
        modelHistoryApiFn: voucherTypeApi.getHistory,
        recordLabel: (row) => row?.name || 'Voucher Type',
        onDeleteSuccess: () => {
            fetchItems(company, pageNo, pageSize)
        },
    })

    const openJournalModal = useCallback((mode, journal = null) => {
        setModalMode(mode)
        recordActions.setSelectedRecord(journal)
        setModalError('')
        journalModal.show()
    }, [journalModal, recordActions])

    // Form Submission
    const handleSaveJournal = useCallback(async (data) => {
        setSubmitting(true)
        setModalError('')
        try {
            if (modalMode === 'create') {
                await voucherTypeApi.create(data)
                showToast('Voucher type created successfully.', 'success')
            } else {
                await voucherTypeApi.update(recordActions.selectedRecord.id, data)
                showToast('Voucher type updated successfully.', 'success')
            }
            journalModal.hide()
            fetchItems(company, pageNo, pageSize)
        } catch (err) {
            setModalError(err.message || 'Failed to save voucher type')
        } finally {
            setSubmitting(false)
        }
    }, [modalMode, recordActions.selectedRecord, company, pageNo, pageSize, journalModal, fetchItems])

    const { columns, actions } = useVoucherTypeTableConfig({
        can,
        selectedCompany: company,
        onView: (row) => openJournalModal('view', row),
        onEdit: (row) => openJournalModal('edit', row),
        onDelete: (row) => {
            recordActions.setSelectedRecord(row)
            recordActions.deleteConfirmModal.show()
        },
        onHistory: (row) => {
            recordActions.setSelectedRecord(row)
            recordActions.recordHistoryModal.show()
        },
    })

    // Filter list client-side to handle search
    const filteredJournals = useMemo(() => {
        if (!searchText.trim()) return itemsList
        const q = searchText.toLowerCase()
        return itemsList.filter((j) =>
            j.name?.toLowerCase().includes(q) ||
            j.category?.toLowerCase().includes(q)
        )
    }, [itemsList, searchText])

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || initLoading}
                subName="Accounting"
                title="Voucher Types"
            >
                <PageTitle title="Voucher Types" />

                <BackToSetupLink />

                <Row>
                    <Col xl={12}>
                        <VoucherTypeFilters
                            companyOptions={companyOptions}
                            company={company}
                            onCompanyChange={handleCompanyChange}
                            canCreate={can.create}
                            onCreateClick={() => openJournalModal('create')}
                            canAuditViewModel={can.auditViewModel}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                        />

                        <SmartTableSection
                            title="All Voucher Types"
                            titleIcon="solar:clipboard-list-broken"
                            titleBadge={pagination.totalRecords}
                            company={company}
                            data={filteredJournals}
                            columns={columns}
                            actions={actions}
                            pagination={pagination}
                            tableLoading={tableLoading}
                            searchPlaceholder="Search by Code, Name, Category…"
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            onPageChange={(p) => patchUrl({ page: String(p) })}
                            pageSize={pageSize}
                            onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
                            onRowClick={(record) => router.push(`/accounting/voucher-management?company=${company}&journal_id=${record.id}`)}
                            rowClassName="entity-list-row cursor-pointer"
                            emptyText="No Voucher Types Found."
                            selectCompanyText="Select A Company To Load Voucher Types."
                        />
                    </Col>
                </Row>

                <JournalModal
                    show={journalModal.open}
                    mode={modalMode}
                    journal={recordActions.selectedRecord}
                    onHide={() => {
                        journalModal.hide()
                        recordActions.setSelectedRecord(null)
                    }}
                    onSave={handleSaveJournal}
                    submitting={submitting}
                    error={modalError}
                    showAlert={(msg, type) => showToast(msg, type)}
                    companies={companies}
                    preselectedCompany={company}
                    journalCategories={journalCategories}
                    utilsLoading={initLoading}
                />

                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    )
}

export default JournalTypeManagementPage