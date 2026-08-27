'use client'

import { useEffect, useState, useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import useFetchList from '@/hooks/useFetchList'
import useModuleFilters from '@/hooks/useModuleFilters'
import useCompanyFilter from '@/hooks/useCompanyFilter'
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions'
import SmartTableSection from '@/components/table/SmartTableSection'

import { taxBracketApi } from './utils/taxBracketApi'
import { useTaxBracketTableConfig } from './hooks/useTaxBracketTableConfig'
import TaxBracketFilters from './components/TaxBracketFilters'
import CreateTaxBracketModal from './modals/CreateTaxBracketModal'
import EditTaxBracketModal from './modals/EditTaxBracketModal'
import ViewTaxBracketModal from './modals/ViewTaxBracketModal'

export const TaxBracketsTab = ({ isTab = false }) => {
    const searchParams = useSearchParams()
    const [submitting, setSubmitting] = useState(false)

    // 1. Permission checks
    const { loading: permissionsLoading, can } = useModulePermissions('tax-brackets', [
        'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'
    ])

    // Company state
    const [company, setCompany] = useState(() => searchParams.get('company') || '')

    // 2. Global Company Filter
    const {
        companies,
        loading: initLoading,
    } = useCompanyFilter(
        async () => {
            try {
                const res = await taxBracketApi.getUtils('true')
                if (res) {
                    return res.companies || []
                }
            } catch (err) {
                console.error('Error fetching tax bracket utils:', err)
            }
            return []
        },
        {
            onCompanySelected: (id) => {
                setCompany(id)
            },
        }
    )

    // 3. Module filters (search, gender) sync
    const {
        pageNo,
        pageSize,
        searchText,
        setSearchText,
        activeFilters,
        activeFilterCount,
        handleFilterChange,
        handleClearFilters,
        handleCompanyChange: handleCompanyFilterChange,
        handlePageChange,
        handlePageSizeChange,
    } = useModuleFilters({
        selectedCompany: company,
        setSelectedCompany: setCompany,
        filterKeys: ['gender'],
        defaultPageSize: 20,
    })

    // 4. Fetch list hook
    const {
        dataList: taxBrackets,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList: fetchTaxBrackets,
    } = useFetchList(taxBracketApi.list, {
        errorMessage: 'Failed to fetch tax brackets.',
    })

    // Fetch list whenever company, pagination or active filter parameters change
    useEffect(() => {
        if (company && !initLoading) {
            fetchTaxBrackets(company, pageNo, pageSize, activeFilters)
        }
    }, [company, pageNo, pageSize, activeFilters, fetchTaxBrackets, initLoading])

    // Modals state
    const createModal = useModal()
    const editModal = useModal()
    const viewModal = useModal()
    const [editingRecord, setEditingRecord] = useState(null)
    const [viewingRecordId, setViewingRecordId] = useState(null)

    const handleOpenView = (record) => {
        setViewingRecordId(record.id)
        viewModal.show()
    }

    const handleCloseView = () => {
        viewModal.hide()
        setViewingRecordId(null)
    }

    const handleOpenEdit = (record) => {
        setEditingRecord(record)
        editModal.show()
    }

    const handleCloseEdit = () => {
        editModal.hide()
        setEditingRecord(null)
    }

    // 5. Standard Record Actions (Delete, Auditing)
    const recordActions = useRecordActions({
        modelName: 'Tax Bracket',
        selectedCompany: company,
        deleteApiFn: taxBracketApi.delete,
        historyApiFn: taxBracketApi.getHistory,
        modelHistoryApiFn: taxBracketApi.getModelHistory,
        recordLabel: (row) => row?.bracket_name || `#${row?.id}`,
        onDeleteSuccess: () => {
            fetchTaxBrackets(company, pageNo, pageSize, activeFilters)
        },
    })

    // 6. Table configuration
    const { columns, actions, searchPlaceholder } = useTaxBracketTableConfig({
        onView: handleOpenView,
        onEdit: handleOpenEdit,
        onDelete: recordActions.deleteConfirmModal.show,
        onHistory: recordActions.recordHistoryModal.show,
    })

    // Form Submissions
    const handleCreate = async (data) => {
        setSubmitting(true)
        try {
            await taxBracketApi.create(data)
            showToast('Tax bracket created successfully.', 'success')
            createModal.hide()
            fetchTaxBrackets(company, pageNo, pageSize, activeFilters)
        } catch (err) {
            showToast(err.message || 'Failed to create tax bracket.', 'danger')
        } finally {
            setSubmitting(false)
        }
    }

    const handleUpdate = async (id, data) => {
        setSubmitting(true)
        try {
            await taxBracketApi.update(id, data)
            showToast('Tax bracket updated successfully.', 'success')
            handleCloseEdit()
            fetchTaxBrackets(company, pageNo, pageSize, activeFilters)
        } catch (err) {
            showToast(err.message || 'Failed to update tax bracket.', 'danger')
        } finally {
            setSubmitting(false)
        }
    }

    const genderOptions = useMemo(() => [
        { value: 'male', label: 'Male' },
        { value: 'female', label: 'Female' },
    ], [])

    return (
        <PageAccessGuard featureName="tax-brackets" requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || initLoading}
                subName="Payroll Management"
                title="Tax Bracket"
                message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}>
                {!isTab && <PageTitle title="Tax Brackets" />}

                <Row>
                    <Col xl={12}>
                        <TaxBracketFilters
                            companies={companies}
                            company={company}
                            onCompanyChange={handleCompanyFilterChange}
                            genderOptions={genderOptions}
                            gender={activeFilters.gender || ''}
                            onGenderChange={(value) => handleFilterChange('gender', value)}
                            onResetFilters={handleClearFilters}
                            activeFilterCount={activeFilterCount}
                            canCreate={can.create}
                            onCreateClick={createModal.show}
                            canAuditViewModel={can.auditViewModel}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                        />

                        <SmartTableSection
                            title="Tax Brackets List"
                            columns={columns}
                            data={taxBrackets}
                            actions={actions}
                            can={can}
                            company={company}
                            loading={tableLoading}
                            pagination={pagination}
                            onPageChange={handlePageChange}
                            onPageSizeChange={handlePageSizeChange}
                            onCreateClick={createModal.show}
                            searchPlaceholder={searchPlaceholder}
                            searchText={searchText}
                            searchValue={searchText}
                            onSearchChange={setSearchText}
                            showSerial={true}
                            striped={false}
                            bordered={true}
                        />
                    </Col>
                </Row>

                <CreateTaxBracketModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreate}
                    companies={companies}
                    companyId={company}
                    genderOptions={genderOptions}
                    submitting={submitting}
                />

                <EditTaxBracketModal
                    show={editModal.open}
                    onHide={handleCloseEdit}
                    onSubmit={handleUpdate}
                    record={editingRecord}
                    companies={companies}
                    genderOptions={genderOptions}
                    submitting={submitting}
                />

                <ViewTaxBracketModal
                    show={viewModal.open}
                    onHide={handleCloseView}
                    recordId={viewingRecordId}
                />

                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    )
}
