'use client';

import { useCallback, useMemo, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useSearchParams } from 'next/navigation';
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

import { payrollGroupApi } from './utils/payrollGroupApi';
import PayrollGroupFilters from './components/PayrollGroupFilters';
import { usePayrollGroupTableConfig } from './hooks/usePayrollGroupTableConfig';
import PayrollGroupFormModal from './modals/PayrollGroupFormModal';

const FEATURE_NAME = 'payroll-group';

/**
 * Payroll groups: named sets of employees ("Operators", "Drivers") that the payroll records
 * sheet and the disbursement To Pay / Paid tabs can be filtered by. Reports never read them.
 */
export default function PayrollGroupsPage() {
    const searchParams = useSearchParams();
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model',
    ]);

    const {
        companies,
        companyId: company,
        loading: companyLoading,
        handleCompanyChange,
    } = useCompanyFilter(async () => {
        const res = await payrollGroupApi.getUtils({ static: 'true' });
        return res?.companies || [];
    });

    const dropdownConfig = useMemo(() => ({
        company: { value: company, queryParamKey: 'company_id' },
        is_active: {
            apiKey: 'static',
            queryParamKey: 'is_active',
            label: 'Status',
            options: [{ value: 'true', label: 'Active' }, { value: 'false', label: 'Inactive' }],
            isStatic: true,
        },
    }), [company]);

    const {
        appliedFilters: baseAppliedFilters,
        fields,
        handleFilterChange,
        handleClearFilters,
        searchText,
        setSearchText,
        pageNo,
        pageSize,
        activeFilters,
        patchUrl,
    } = useDependencyDropdowns(payrollGroupApi.getUtils, dropdownConfig, { defaultPageSize: 20 });

    const appliedFilters = useMemo(() => baseAppliedFilters.map((f) => (
        f.key === 'is_active' ? { ...f, value: String(f.value) === 'true' ? 'Active' : 'Inactive' } : f
    )), [baseAppliedFilters]);

    const handleRemoveFilter = useCallback((key) => {
        if (key === 'is_active') {
            handleFilterChange('is_active', '');
            patchUrl({ is_active: null, page: '1' });
        }
    }, [handleFilterChange, patchUrl]);

    const handleResetAllFilters = useCallback(() => {
        handleClearFilters();
        patchUrl({ is_active: null, page: '1' });
    }, [handleClearFilters, patchUrl]);

    const {
        dataList: groups,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList,
    } = useFetchList(payrollGroupApi.get, {
        companyId: company,
        page: pageNo,
        pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: Boolean(company) && !companyLoading,
        errorMessage: 'Failed to fetch payroll groups.',
    });

    const refresh = useCallback(
        () => fetchList(company, pageNo, pageSize, activeFilters),
        [fetchList, company, pageNo, pageSize, activeFilters],
    );

    const formModal = useModal();
    const [editing, setEditing] = useState(null);

    const recordActions = useRecordActions({
        modelName: 'Payroll Group',
        basePath: '/payroll/payroll-groups',
        selectedCompany: company,
        deleteApiFn: payrollGroupApi.delete,
        historyApiFn: payrollGroupApi.getHistory,
        modelHistoryApiFn: payrollGroupApi.getModelHistory,
        recordLabel: (row) => row?.name || `Payroll Group #${row?.id}`,
        onDeleteSuccess: refresh,
    });

    const openCreate = () => { setEditing(null); formModal.show(); };
    const openEdit = (row) => { setEditing(row); formModal.show(); };

    const { columns, actions } = usePayrollGroupTableConfig({
        can,
        onEdit: openEdit,
        onHistory: recordActions.recordHistoryModal.show,
        onDelete: recordActions.deleteConfirmModal.show,
    });

    const statusField = fields.find((f) => f.queryParamKey === 'is_active');

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || companyLoading}
                selectedCompany={company}
                subName="Payroll"
                title="Payroll Groups"
            >
                <PageTitle title="Payroll Groups" />
                <Row>
                    <Col xl={12}>
                        <PayrollGroupFilters
                            companyOptions={companies}
                            company={company}
                            onCompanyChange={handleCompanyChange}
                            status={statusField ? statusField.value : (searchParams.get('is_active') || '')}
                            onStatusChange={(val) => handleFilterChange('is_active', val)}
                            onResetFilters={handleResetAllFilters}
                            onRemoveFilter={handleRemoveFilter}
                            activeFilterCount={appliedFilters.length}
                            appliedFilters={appliedFilters}
                            canCreate={can.create}
                            canAuditViewModel={can.auditViewModel}
                            onCreateClick={openCreate}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                        />
                        <SmartTableSection
                            title="Payroll Groups"
                            titleIcon="solar:users-group-rounded-broken"
                            data={groups}
                            columns={columns}
                            actions={actions}
                            can={can}
                            isNavigation={false}
                            searchPlaceholder="search by group name or employee ID"
                            pagination={pagination}
                            tableLoading={tableLoading}
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            pageSize={pageSize}
                            onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
                            onPageChange={(p) => patchUrl({ page: String(p) })}
                            company={company}
                            onRowClick={can.update ? openEdit : undefined}
                            rowClassName={can.update ? 'entity-list-row cursor-pointer' : 'entity-list-row'}
                            emptyText="No payroll groups yet. Create one to filter payroll screens by it."
                        />
                    </Col>
                </Row>

                <PayrollGroupFormModal
                    show={formModal.open}
                    onHide={() => { formModal.hide(); setEditing(null); }}
                    onSaved={() => { formModal.hide(); setEditing(null); refresh(); }}
                    record={editing}
                    companies={companies}
                    preselectedCompany={company}
                />
                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
}
