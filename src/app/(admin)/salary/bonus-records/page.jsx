'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Col, Row } from 'react-bootstrap';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';
import PageTitle from '@/components/ui/PageTitle';
import { useModal } from '@/hooks/useModalView';
import useModulePermissions from '@/hooks/useModulePermissions';
import useCompanyFilter from '@/hooks/useCompanyFilter';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import useFetchList from '@/hooks/useFetchList';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import SmartTableSection from '@/components/table/SmartTableSection';
import { showToast } from '@/utils/toast';
import BulkUploadModal from '@/components/bulk/BulkUploadModal';
import BulkJobHistoryModal from '@/components/bulk/BulkJobHistoryModal';
import AppButton from '@/components/ui/AppButton';
import useRowSelection from '@/hooks/useRowSelection';
import makeSelectionColumn from '@/components/table/SelectionColumn';

// Module-Specific API, Components, Modals, and Table Config
import { bonusRecordsApi, bonusRecordsBulkApi } from './utils/bonusRecordsApi';
import BonusRecordsFilters from './components/BonusRecordsFilters';
import { useBonusRecordsTableConfig } from './hooks/useBonusRecordsTableConfig';
import CreateBonusRecordModal from './modals/CreateBonusRecordModal';
import BulkBonusActionModal from './modals/BulkBonusActionModal';

const FEATURE_NAME = 'bonus-records';

const DEFAULT_STATUS_OPTIONS = [
    { value: 'PENDING', label: 'Pending Approval' },
    { value: 'APPROVED', label: 'Approved' },
    { value: 'REJECTED', label: 'Rejected' },
    { value: 'PAID', label: 'Paid' },
];

export default function BonusRecordsPage() {
    const router = useRouter();

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view',
        'create',
        'update',
        'delete',
        'approve',
        'reject',
        'audit-view',
        'audit-view-model',
        'bulk-upload-excel',
        'bulk-upload-csv',
        'bulk-upload-json',
    ]);

    const [statusOptions, setStatusOptions] = useState(DEFAULT_STATUS_OPTIONS);

    // 2. Global Company Filter Context
    const {
        companies,
        companyId: company,
        loading: companyLoading,
        handleCompanyChange,
    } = useCompanyFilter(async () => {
        const res = await bonusRecordsApi.getUtils({ static: 'true' });
        if (res?.status) {
            if (Array.isArray(res.status)) {
                setStatusOptions(res.status);
            } else if (typeof res.status === 'object') {
                setStatusOptions(
                    Object.entries(res.status).map(([k, v]) => ({
                        value: k,
                        label: v,
                    }))
                );
            }
        }
        return res?.companies || [];
    });

    // 3. Dropdowns & URL Synchronization
    const dropdownConfig = useMemo(
        () => ({
            company: {
                value: company,
                queryParamKey: 'company_id',
            },
            employee_id: {
                dependsOn: 'company',
                apiKey: 'employee',
                queryParamKey: 'employee_id',
                responseKey: 'employees',
                searchParam: 'employee_search',
                pageParam: 'employees_page',
                label: 'Employee',
                labelKey: (emp) => {
                    const fullName = [emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name].filter(Boolean).join(' ');
                    return `${emp.employee_id} - ${fullName}`;
                },
                valueKey: 'employee_id',
            },
            bonus_type_id: {
                dependsOn: 'company',
                apiKey: 'bonus_type',
                queryParamKey: 'bonus_type_id',
                responseKey: 'bonus_type',
                searchParam: 'bonus_type_search',
                pageParam: 'bonus_types_page',
                label: 'Bonus Type',
                labelKey: (item) => `${item.bonus_name} (${item.bonus_code})`,
                valueKey: 'id',
            },
            pay_period_id: {
                dependsOn: 'company',
                apiKey: 'pay_period',
                queryParamKey: 'pay_period_id',
                responseKey: 'payperiods',
                searchParam: 'pay_period_search',
                pageParam: 'payperiods_page',
                label: 'Pay Period',
                labelKey: 'period_name',
                valueKey: 'id',
            },
            status: {
                queryParamKey: 'status',
                label: 'Status',
            },
            bonus_date_from: {
                queryParamKey: 'bonus_date_from',
                label: 'Bonus Date From',
            },
            bonus_date_to: {
                queryParamKey: 'bonus_date_to',
                label: 'Bonus Date To',
            },
        }),
        [company]
    );

    const {
        appliedFilters,
        fields,
        handleFilterChange,
        handleClearFilters,
        handleRemoveFilter,
        searchText,
        setSearchText,
        pageNo,
        pageSize,
        activeFilters,
        activeFilterCount,
        patchUrl,
    } = useDependencyDropdowns(bonusRecordsApi.getUtils, dropdownConfig, {
        defaultPageSize: 20,
    });

    // 4. Paginated List Fetching
    const {
        dataList: bonusRecords,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList,
    } = useFetchList(bonusRecordsApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: Boolean(company) && !companyLoading,
        errorMessage: 'Failed to fetch bonus records.',
    });

    // 5. Modal Controllers
    const createModal = useModal();
    const bulkUploadModal = useModal();
    const bulkHistoryModal = useModal();
    const [submitting, setSubmitting] = useState(false);

    // 6. Record Actions Orchestrator (View Details Navigation, Row History, Model History)
    // Note: per-record Edit, Delete, Approve, Reject, and Mark-as-paid live on the Details Page;
    // this page only offers bulk Approve / Reject over a multi-selection.
    const recordActions = useRecordActions({
        modelName: 'Bonus Record',
        basePath: '/salary/bonus-records',
        selectedCompany: company,
        urlCompanyKey: 'company_id',
        deleteApiFn: bonusRecordsApi.delete,
        historyApiFn: bonusRecordsApi.getHistory,
        modelHistoryApiFn: bonusRecordsApi.getModelHistory,
        recordLabel: (row) => `${row?.employee_full_name || row?.employee} - ${row?.bonus_type_name || `#${row?.id}`}`,
        onDeleteSuccess: () => fetchList(company, pageNo, pageSize, activeFilters),
    });

    // 7. Table Columns and Row Actions
    const { columns, actions } = useBonusRecordsTableConfig({
        can,
        onView: recordActions.handleView,
        onHistory: recordActions.recordHistoryModal.show,
    });

    // 8. Bulk Approve / Reject (pending records only)
    const canBulkDecide = Boolean(can.approve || can.reject);
    const isPending = useCallback((row) => row?.status === 'PENDING', []);
    const selection = useRowSelection(bonusRecords, isPending);
    const bulkActionModal = useModal();
    const [bulkActionType, setBulkActionType] = useState('approve'); // 'approve' | 'reject'

    const handleOpenBulkAction = (action) => {
        if (!selection.validIds.length) {
            showToast('Please select at least one pending bonus record.', 'warning');
            return;
        }
        setBulkActionType(action);
        bulkActionModal.show();
    };

    const selectionColumns = useMemo(
        () =>
            selection.filterColumns([
                makeSelectionColumn(selection, {
                    ineligibleTitle: 'Only pending bonus records can be approved or rejected.',
                }),
                ...columns,
            ]),
        [columns, selection]
    );

    // Handle Create Submission
    const handleCreate = async (payload) => {
        setSubmitting(true);
        try {
            const created = await bonusRecordsApi.create(payload);
            showToast('Bonus record created successfully.', 'success');
            createModal.hide();
            const newId = created?.id || created?.pk;
            if (newId) {
                router.push(`/salary/bonus-records/${newId}`);
            } else {
                fetchList(company, pageNo, pageSize, activeFilters);
            }
        } catch (err) {
            showToast(err.message || 'Failed to create bonus record.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || companyLoading}
                subName="Salary Administration"
                title="Bonus Records"
            >
                <PageTitle title="Bonus Records" subName="Salary Administration" />

                <Row>
                    <Col xl={12}>
                        {/* High-density Filter Bar */}
                        <BonusRecordsFilters
                            companyOptions={companies}
                            company={company}
                            onCompanyChange={handleCompanyChange}
                            fields={fields}
                            statusOptions={statusOptions}
                            onFilterChange={handleFilterChange}
                            onResetFilters={handleClearFilters}
                            onRemoveFilter={handleRemoveFilter}
                            activeFilterCount={activeFilterCount}
                            appliedFilters={appliedFilters}
                            canCreate={can.create}
                            canAuditViewModel={can.auditViewModel}
                            onCreateClick={createModal.show}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                            can={can}
                            onBulkUpload={bulkUploadModal.show}
                            onBulkHistory={bulkHistoryModal.show}
                        />

                        {/* Standardized Smart Table */}
                        <SmartTableSection
                            data={bonusRecords}
                            columns={selectionColumns}
                            actions={actions}
                            can={can}
                            searchPlaceholder="search by employee name or id"
                            pagination={pagination}
                            tableLoading={tableLoading}
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            pageSize={pageSize}
                            onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
                            onPageChange={(p) => patchUrl({ page: String(p) })}
                            company={company}
                            onRowClick={recordActions.handleView}
                            searchActions={
                                company && canBulkDecide ? (
                                    <AppButton
                                        variant={selection.active ? 'danger' : 'outline-primary'}
                                        icon={
                                            selection.active
                                                ? 'solar:close-circle-broken'
                                                : 'solar:checklist-minimalistic-broken'
                                        }
                                        onClick={selection.toggle}
                                    >
                                        {selection.active ? 'Cancel Selection' : 'Multi-Select'}
                                    </AppButton>
                                ) : null
                            }
                            bulkActionsSection={
                                selection.active && canBulkDecide ? (
                                    <div className="d-flex align-items-center gap-2 flex-wrap">
                                        <span className="fs-13 text-muted">
                                            {selection.validIds.length} record
                                            {selection.validIds.length === 1 ? '' : 's'} selected
                                        </span>
                                        {can.approve && (
                                            <AppButton
                                                variant="success"
                                                size="sm"
                                                icon="solar:check-circle-broken"
                                                onClick={() => handleOpenBulkAction('approve')}
                                                disabled={!selection.validIds.length}
                                            >
                                                Bulk Approve
                                            </AppButton>
                                        )}
                                        {can.reject && (
                                            <AppButton
                                                variant="danger"
                                                size="sm"
                                                icon="solar:close-circle-broken"
                                                onClick={() => handleOpenBulkAction('reject')}
                                                disabled={!selection.validIds.length}
                                            >
                                                Bulk Reject
                                            </AppButton>
                                        )}
                                    </div>
                                ) : null
                            }
                        />
                    </Col>
                </Row>

                {/* Create Modal */}
                <CreateBonusRecordModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreate}
                    companies={companies}
                    preselectedCompany={company}
                    submitting={submitting}
                />

                {/* Bulk Upload Modal */}
                <BulkUploadModal
                    show={bulkUploadModal.open}
                    onHide={bulkUploadModal.hide}
                    api={bonusRecordsBulkApi}
                    company={company}
                    can={can}
                    title="Bulk Upload Bonus Records"
                    onCompleted={() => fetchList(company, pageNo, pageSize, activeFilters)}
                />

                {/* Bulk Job History Modal */}
                <BulkJobHistoryModal
                    show={bulkHistoryModal.open}
                    onHide={bulkHistoryModal.hide}
                    api={bonusRecordsBulkApi}
                    company={company}
                    title="Bonus Records Bulk Upload History"
                    onCompleted={() => fetchList(company, pageNo, pageSize, activeFilters)}
                />

                {/* Bulk Approve / Reject Modal */}
                <BulkBonusActionModal
                    show={bulkActionModal.open}
                    onHide={bulkActionModal.hide}
                    action={bulkActionType}
                    selectedRows={selection.validRows}
                    onSuccess={() => {
                        selection.clear();
                        fetchList(company, pageNo, pageSize, activeFilters);
                    }}
                />

                {/* Global Model and Row History Modals */}
                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
}