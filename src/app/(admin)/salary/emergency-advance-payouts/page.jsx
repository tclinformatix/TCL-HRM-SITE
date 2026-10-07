'use client';

import { useMemo, useState } from 'react';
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

import EmergencyAdvancePayoutFilters from './components/EmergencyAdvancePayoutFilters';
import CreateEmergencyAdvancePayoutModal from './modals/CreateEmergencyAdvancePayoutModal';
import EditEmergencyAdvancePayoutModal from './modals/EditEmergencyAdvancePayoutModal';
import { emergencyAdvancePayoutApi } from './utils/emergencyAdvancePayoutApi';
import { useEmergencyAdvancePayoutTableConfig } from './hooks/useEmergencyAdvancePayoutTableConfig';

const FEATURE_NAME = 'emergency-advance-payout';

const EmergencyAdvancePayoutsPage = () => {
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view',
        'create',
        'update',
        'delete',
        'disburse',
        'audit-view',
        'audit-view-model',
    ]);

    const dropdownFields = useMemo(
        () => ({
            employee: {
                dependsOn: 'company',
                apiKey: 'employee',
                queryParamKey: 'employee_id',
                responseKey: 'employees',
                searchParam: 'employee_search',
                pageParam: 'employees_page',
                label: 'Employee',
                valueKey: 'employee_id',
                labelKey: (emp) =>
                    `${emp.employee_id} - ${[emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name]
                        .filter(Boolean)
                        .join(' ')}`,
            },
            pay_period: {
                dependsOn: 'company',
                apiKey: 'pay_period',
                queryParamKey: 'pay_period_id',
                responseKey: 'payperiods',
                label: 'Pay Period',
                valueKey: 'id',
                labelKey: 'period_name',
            },
            status: {
                dependsOn: 'company',
                apiKey: 'static',
                queryParamKey: 'status',
                responseKey: 'status',
                label: 'Status',
                valueKey: 'id',
                labelKey: 'name',
            },
            kind: {
                dependsOn: 'company',
                apiKey: 'static',
                queryParamKey: 'kind',
                responseKey: 'kind',
                label: 'Type',
                valueKey: 'id',
                labelKey: 'name',
            },
        }),
        []
    );

    const {
        companies,
        companyId: company,
        loading: initLoading,
        handleCompanyChange,
    } = useCompanyFilter(() =>
        emergencyAdvancePayoutApi.getUtils({ static: 'true' }).then((r) => r.companies || [])
    );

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
    } = useDependencyDropdowns(
        emergencyAdvancePayoutApi.getUtils,
        {
            company: { value: company, queryParamKey: 'company_id' },
            ...dropdownFields,
        },
        { defaultPageSize: 10 }
    );

    const {
        dataList,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList,
    } = useFetchList(emergencyAdvancePayoutApi.get, {
        companyId: company,
        page: pageNo,
        pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: !initLoading,
    });

    const refresh = () => fetchList(company, pageNo, pageSize, activeFilters);

    const createModal = useModal();
    const editModal = useModal();
    const [editing, setEditing] = useState(null);
    const [submittingEdit, setSubmittingEdit] = useState(false);

    const recordActions = useRecordActions({
        modelName: 'Emergency Advance / Early Payout',
        basePath: '/salary/emergency-advance-payouts',
        selectedCompany: company,
        deleteApiFn: emergencyAdvancePayoutApi.delete,
        historyApiFn: emergencyAdvancePayoutApi.getHistory,
        modelHistoryApiFn: emergencyAdvancePayoutApi.getHistory,
        onDeleteSuccess: refresh,
    });

    const handleSaved = (record, disbursed) => {
        createModal.hide();
        showToast(
            disbursed
                ? 'Salary disbursed and recorded as an early payout.'
                : 'Record created in Not Migrated status. Import it from Salary Advance Management to raise the advance.',
            'success'
        );
        refresh();
    };

    const handleEdit = (row) => {
        setEditing(row);
        editModal.show();
    };

    const handleEditSubmit = async (data) => {
        if (!editing?.id) return;
        setSubmittingEdit(true);
        try {
            await emergencyAdvancePayoutApi.update(editing.id, data);
            showToast('Record updated.', 'success');
            editModal.hide();
            refresh();
        } catch (err) {
            showToast(err.message || 'Failed to update the record.', 'danger');
        } finally {
            setSubmittingEdit(false);
        }
    };

    const { columns, actions } = useEmergencyAdvancePayoutTableConfig({
        onView: recordActions.handleView,
        onEdit: handleEdit,
        onDelete: recordActions.deleteConfirmModal.show,
        onHistory: recordActions.recordHistoryModal.show,
    });

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || initLoading}
                subName="Salary Advance"
                title="Emergency Advance & Early Payouts"
            >
                <PageTitle title="Emergency Advance & Early Payouts" />

                <Row>
                    <Col xl={12}>
                        <EmergencyAdvancePayoutFilters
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
                            onCreateClick={createModal.show}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                        />

                        <SmartTableSection
                            data={dataList}
                            columns={columns}
                            actions={actions}
                            can={can}
                            pagination={pagination}
                            tableLoading={tableLoading}
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            searchPlaceholder="Search by employee name, ID, pay period, status"
                            pageSize={pageSize}
                            onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
                            onPageChange={(p) => patchUrl({ page: String(p) })}
                            company={company}
                            onRowClick={recordActions.handleView}
                        />
                    </Col>
                </Row>

                <CreateEmergencyAdvancePayoutModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    companies={companies}
                    preselectedCompany={company}
                    canDisburse={can.disburse}
                    onSaved={handleSaved}
                />

                <EditEmergencyAdvancePayoutModal
                    show={editModal.open}
                    onHide={editModal.hide}
                    onSubmit={handleEditSubmit}
                    record={editing}
                    submitting={submittingEdit}
                />

                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

export default EmergencyAdvancePayoutsPage;
