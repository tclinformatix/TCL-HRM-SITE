'use client'

import { useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import PageTitle from '@/components/ui/PageTitle'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import SmartTableSection from '@/components/table/SmartTableSection'
import useModulePermissions from '@/hooks/useModulePermissions'
import useCompanyFilter from '@/hooks/useCompanyFilter'
import useModuleFilters from '@/hooks/useModuleFilters'
import useFetchList from '@/hooks/useFetchList'
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'

import { attendancePayRuleApi } from './utils/attendancePayRuleApi'
import { useAttendancePayRuleTableConfig } from './hooks/useAttendancePayRuleTableConfig'
import { useScopePickers } from './hooks/useScopePickers'
import AttendancePayRuleFilters from './components/AttendancePayRuleFilters'
import CreateAttendancePayRuleModal from './modals/CreateAttendancePayRuleModal'
import EditAttendancePayRuleModal from './modals/EditAttendancePayRuleModal'
import PreviewAttendancePayRuleModal from './modals/PreviewAttendancePayRuleModal'

// `add_choices` returns a `{value: label}` map; the dropdowns want `[{value, label}]`.
const toOptions = (choiceMap = {}) =>
    Object.entries(choiceMap).map(([value, label]) => ({ value, label }))

// `MetadataBuilder.add_queryset` wraps its rows in `{count, next, results}`, while
// `add_serializer` returns a bare array. Both shapes arrive from the same utils
// endpoint, so unwrap defensively rather than assuming one of them.
const rowsOf = (payload) =>
    Array.isArray(payload) ? payload : payload?.results || []

/**
 * What a day of each attendance status is worth in money.
 *
 * Gated on `payroll-settings` rather than a feature of its own: this is payroll
 * configuration edited by the same people on the same page, and the backend nests the
 * endpoints under `payroll-settings/` for the same reason. Nothing new has to be added
 * to the navigation tree or the permission matrix.
 */
export const AttendancePayRulesTab = ({ isTab = false }) => {
    const FEATURE_NAME = 'payroll-settings'
    const searchParams = useSearchParams()
    const [submitting, setSubmitting] = useState(false)

    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME)

    const [company, setCompany] = useState(() => searchParams.get('company') || '')
    const [choices, setChoices] = useState({ status_choices: {}, mode_choices: {} })

    // 1. Company context and the static choices behind the form's selectors.
    const { companies, loading: initLoading } = useCompanyFilter(
        async () => {
            try {
                const res = await attendancePayRuleApi.getUtils({ static: 'true' })
                if (res) {
                    setChoices({
                        status_choices: res.status_choices || {},
                        mode_choices: res.mode_choices || {},
                    })
                    return rowsOf(res.companies)
                }
            } catch (err) {
                console.error('Error fetching attendance pay rule utils:', err)
            }
            return []
        },
        {
            onCompanySelected: (id) => setCompany(id),
        }
    )

    // 2. The location and department pickers, searched on the server. The backend
    //    returns 20 rows per request and this company has 141 departments, so a
    //    client-side filter over one preloaded page could never find most of them.
    const {
        locationOptions,
        locationLoading,
        onLocationSearch,
        departmentOptions,
        departmentLoading,
        onDepartmentSearch,
    } = useScopePickers(company)

    // 3. Filter and pagination state, synced to the URL.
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
        filterKeys: ['status', 'location_id', 'department_id', 'is_active'],
        defaultPageSize: 20,
    })

    // 4. The list. Unpaginated by design — a company has one rule per status per scope,
    //    and a narrower rule only reads correctly next to the one it overrides.
    const {
        dataList: rules,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList: fetchRules,
    } = useFetchList(attendancePayRuleApi.list, {
        errorMessage: 'Failed to fetch attendance pay rules.',
    })

    useEffect(() => {
        if (company && !initLoading) {
            fetchRules(company, pageNo, pageSize, activeFilters)
        }
    }, [company, pageNo, pageSize, activeFilters, fetchRules, initLoading])

    // 5. Modals.
    const createModal = useModal()
    const editModal = useModal()
    const previewModal = useModal()
    const [editingRecord, setEditingRecord] = useState(null)

    const handleOpenEdit = (record) => {
        setEditingRecord(record)
        editModal.show()
    }

    const handleCloseEdit = () => {
        editModal.hide()
        setEditingRecord(null)
    }

    // 6. Delete and audit history.
    const recordActions = useRecordActions({
        modelName: 'Attendance Pay Rule',
        selectedCompany: company,
        deleteApiFn: attendancePayRuleApi.delete,
        historyApiFn: attendancePayRuleApi.getHistory,
        modelHistoryApiFn: attendancePayRuleApi.getModelHistory,
        recordLabel: (row) =>
            row ? `${row.status_display} — ${row.scope_label}` : 'Attendance Pay Rule',
        onDeleteSuccess: () => fetchRules(company, pageNo, pageSize, activeFilters),
    })

    const { columns, actions, searchPlaceholder } = useAttendancePayRuleTableConfig({
        onEdit: handleOpenEdit,
        onDelete: recordActions.deleteConfirmModal.show,
        onHistory: recordActions.recordHistoryModal.show,
    })

    // 7. Writes.
    const handleCreate = async (data) => {
        setSubmitting(true)
        try {
            await attendancePayRuleApi.create(data)
            showToast('Attendance pay rule created successfully.', 'success')
            createModal.hide()
            fetchRules(company, pageNo, pageSize, activeFilters)
        } catch (err) {
            showToast(err.message || 'Failed to create attendance pay rule.', 'danger')
        } finally {
            setSubmitting(false)
        }
    }

    const handleUpdate = async (id, data) => {
        setSubmitting(true)
        try {
            await attendancePayRuleApi.update(id, data)
            showToast('Attendance pay rule updated successfully.', 'success')
            handleCloseEdit()
            fetchRules(company, pageNo, pageSize, activeFilters)
        } catch (err) {
            showToast(err.message || 'Failed to update attendance pay rule.', 'danger')
        } finally {
            setSubmitting(false)
        }
    }

    const statusOptions = useMemo(() => toOptions(choices.status_choices), [choices.status_choices])
    const modeOptions = useMemo(() => toOptions(choices.mode_choices), [choices.mode_choices])

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || initLoading}
                subName="Payroll"
                title="Attendance Pay Rules"
                message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}>
                {!isTab && <PageTitle title="Attendance Pay Rules" />}

                <Row>
                    <Col xl={12}>
                        <InfoAlert alignStart>
                            These rules decide what a day of each attendance status is worth.
                            A rule is matched against the pay period&apos;s start date, so a
                            closed period always recalculates with the rule it was originally
                            paid under. Where several rules could apply, the narrowest wins:
                            <strong> location + department</strong> beats{' '}
                            <strong>department</strong>, which beats <strong>location</strong>,
                            which beats <strong>company-wide</strong> — decided separately for
                            each status.
                        </InfoAlert>

                        <AttendancePayRuleFilters
                            companies={companies}
                            company={company}
                            onCompanyChange={handleCompanyFilterChange}
                            statusOptions={statusOptions}
                            status={activeFilters.status || ''}
                            onStatusChange={(value) => handleFilterChange('status', value)}
                            locationOptions={locationOptions}
                            locationId={activeFilters.location_id || ''}
                            onLocationChange={(value) => handleFilterChange('location_id', value)}
                            locationLoading={locationLoading}
                            onLocationSearch={onLocationSearch}
                            departmentOptions={departmentOptions}
                            departmentId={activeFilters.department_id || ''}
                            onDepartmentChange={(value) => handleFilterChange('department_id', value)}
                            departmentLoading={departmentLoading}
                            onDepartmentSearch={onDepartmentSearch}
                            isActive={activeFilters.is_active || ''}
                            onIsActiveChange={(value) => handleFilterChange('is_active', value)}
                            onResetFilters={handleClearFilters}
                            isResetDisabled={activeFilterCount === 0}
                            canCreate={can.create}
                            onCreateClick={createModal.show}
                            canAuditViewModel={can.auditViewModel}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                            preActions={
                                company ? (
                                    <AppButton
                                        variant="soft-primary"
                                        icon="solar:eye-broken"
                                        onClick={previewModal.show}
                                        style={{ height: '34px' }}>
                                        Preview Deductions
                                    </AppButton>
                                ) : null
                            }
                        />

                        <SmartTableSection
                            title="Attendance Pay Rules"
                            columns={columns}
                            data={rules}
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
                            emptyText={
                                // "none configured" and "none match your filters" are
                                // different facts, and showing the first while a filter
                                // is applied reads as data loss.
                                activeFilterCount > 0 || searchText
                                    ? 'No attendance pay rules match these filters.'
                                    : 'No attendance pay rules for this company yet.'
                            }
                            showSerial={true}
                            striped={false}
                            bordered={true}
                        />
                    </Col>
                </Row>

                <CreateAttendancePayRuleModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreate}
                    companies={companies}
                    companyId={company}
                    statusOptions={statusOptions}
                    modeOptions={modeOptions}
                    locationOptions={locationOptions}
                    locationLoading={locationLoading}
                    onLocationSearch={onLocationSearch}
                    departmentOptions={departmentOptions}
                    departmentLoading={departmentLoading}
                    onDepartmentSearch={onDepartmentSearch}
                    submitting={submitting}
                />

                <EditAttendancePayRuleModal
                    show={editModal.open}
                    onHide={handleCloseEdit}
                    onSubmit={handleUpdate}
                    record={editingRecord}
                    statusOptions={statusOptions}
                    modeOptions={modeOptions}
                    locationOptions={locationOptions}
                    locationLoading={locationLoading}
                    onLocationSearch={onLocationSearch}
                    departmentOptions={departmentOptions}
                    departmentLoading={departmentLoading}
                    onDepartmentSearch={onDepartmentSearch}
                    submitting={submitting}
                />

                <PreviewAttendancePayRuleModal
                    show={previewModal.open}
                    onHide={previewModal.hide}
                    companyId={company}
                />

                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    )
}

export default AttendancePayRulesTab
