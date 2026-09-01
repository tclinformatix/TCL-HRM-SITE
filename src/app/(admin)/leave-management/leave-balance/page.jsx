'use client';

import { useMemo, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useRouter } from 'next/navigation';
import { showToast } from '@/utils/toast';

// Core Architecture & Guards
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';
import PageTitle from '@/components/ui/PageTitle';

// Hooks
import { useModal } from '@/hooks/useModalView';
import useModulePermissions from '@/hooks/useModulePermissions';
import useCompanyFilter from '@/hooks/useCompanyFilter';
import { useDependencyDropdowns } from '@/hooks/useDependencyDropdowns';
import useFetchList from '@/hooks/useFetchList';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';

// Tables & Components
import SmartTableSection from '@/components/table/SmartTableSection';
import LeaveBalanceFilters from './components/LeaveBalanceFilters';
import CreateLeaveBalanceModal from './modals/CreateLeaveBalanceModal';
import BulkCarryForwardModal from './modals/BulkCarryForwardModal';
import { leaveBalanceApi } from './utils/leaveBalanceApi';
import { useLeaveBalanceTableConfig } from './hooks/useLeaveBalanceTableConfig';

const LeaveBalancesPage = () => {
    const FEATURE_NAME = 'leave-balance';
    const router = useRouter();

    // 1. RBAC Permissions
    const customActions = useMemo(
        () => ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
        []
    );
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, customActions);

    // 2. Cascading Dropdown Schema
    const dropdownFields = useMemo(
        () => ({
            year: {
                queryParamKey: 'year',
                label: 'Year',
            },
            policy: {
                dependsOn: 'company',
                apiKey: 'leave',
                responseKey: 'leave',
                queryParamKey: 'leave_policy_id',
                label: 'Leave Policy',
                valueKey: 'id',
                labelKey: 'leave_type',
            },
            employee: {
                dependsOn: 'company',
                apiKey: 'employee',
                responseKey: 'employees',
                queryParamKey: 'employee_id',
                pageParam: 'employees_page',
                searchParam: 'employee_search',
                label: 'Employee',
                valueKey: 'employee_id',
                labelKey: (item) => {
                    const fullName = [
                        item.employee_first_name,
                        item.employee_middle_name,
                        item.employee_last_name,
                    ]
                        .filter(Boolean)
                        .join(' ') || item.name || item.employee_id;
                    const dept = item.employee_department__name || item.department;
                    return dept
                        ? `${fullName} (${item.employee_id}) - ${dept}`
                        : `${fullName} (${item.employee_id})`;
                },
            },
        }),
        []
    );

    // 3. Global Company Context
    const {
        companies,
        companyId: company,
        loading: initLoading,
        handleCompanyChange,
    } = useCompanyFilter(() =>
        leaveBalanceApi.getUtils({ static: 'true' }).then((r) => r.companies || [])
    );

    // 4. Cascading Dropdowns & URL Sync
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
        handlePageChange,
        handlePageSizeChange,
    } = useDependencyDropdowns(
        leaveBalanceApi.getUtils,
        {
            company: { value: company, queryParamKey: 'company_id' },
            year: dropdownFields.year,
            policy: dropdownFields.policy,
            employee: dropdownFields.employee,
        },
        { defaultPageSize: 20 }
    );

    // 5. Paginated List Fetching
    const {
        dataList: balancesList,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList: fetchBalances,
    } = useFetchList(leaveBalanceApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: !initLoading,
        errorMessage: 'Failed to fetch leave balances.',
    });

    // 6. Record Actions Orchestration
    const createModal = useModal();
    const bulkCarryForwardModal = useModal();
    const [submitting, setSubmitting] = useState(false);
    const [bulkSubmitting, setBulkSubmitting] = useState(false);

    const recordActions = useRecordActions({
        modelName: 'Leave Balance',
        basePath: '/leave-management/leave-balance',
        selectedCompany: company,
        urlCompanyKey: 'company_id',
        deleteApiFn: leaveBalanceApi.delete,
        historyApiFn: leaveBalanceApi.getHistory,
        modelHistoryApiFn: () => leaveBalanceApi.getHistory(null),
        recordLabel: (row) =>
            row?.employee?.employee_full_name
                ? `${row.employee.employee_full_name} — ${row?.leave_policy?.leave_type || 'Leave Balance'} (${row?.year})`
                : `Leave Balance #${row?.id}`,
        onDeleteSuccess: () => {
            fetchBalances();
        },
    });

    const handleCarryForward = async (row) => {
        if (!row?.id) return;
        try {
            await leaveBalanceApi.carryForward(row.id);
            showToast(
                `Leave balance carried forward successfully for ${row?.employee?.employee_full_name || 'employee'}.`,
                'success'
            );
            fetchBalances();
        } catch (err) {
            showToast(err.message || 'Failed to carry forward leave balance.', 'danger');
        }
    };

    const { columns, actions } = useLeaveBalanceTableConfig({
        can,
        onView: recordActions.handleView,
        onCarryForward: handleCarryForward,
        onHistory: recordActions.recordHistoryModal.show,
        onDelete: recordActions.deleteConfirmModal.show,
    });

    const handleCreate = async (payload) => {
        setSubmitting(true);
        try {
            const res = await leaveBalanceApi.create(payload);
            showToast('Leave balance created successfully.', 'success');
            createModal.hide();
            const newId = res?.id || res?.data?.id || res?.pk;
            if (newId) {
                router.push(`/leave-management/leave-balance/${newId}?company_id=${company}`);
            } else {
                fetchBalances();
            }
        } catch (err) {
            showToast(err.message || 'Failed to create leave balance.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleBulkCarryForward = async (payload) => {
        setBulkSubmitting(true);
        try {
            const res = await leaveBalanceApi.bulkCarryForward(payload);
            showToast(res?.message || 'Bulk carry forward completed successfully.', 'success');
            bulkCarryForwardModal.hide();
            fetchBalances();
        } catch (err) {
            showToast(err.message || 'Failed to execute bulk carry forward.', 'danger');
        } finally {
            setBulkSubmitting(false);
        }
    };

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || initLoading}
                subName="Leave Management"
                title="Leave Balances"
            >
                <PageTitle title="Leave Balances" />

                <Row>
                    <Col xl={12}>
                        <LeaveBalanceFilters
                            companyOptions={companies}
                            company={company}
                            onCompanyChange={handleCompanyChange}
                            fields={fields}
                            onFilterChange={handleFilterChange}
                            onResetFilters={handleClearFilters}
                            activeFilterCount={activeFilterCount}
                            appliedFilters={appliedFilters}
                            canCreate={can.create}
                            canUpdate={can.update}
                            canAuditViewModel={can.auditViewModel}
                            onCreateClick={createModal.show}
                            onBulkCarryForward={bulkCarryForwardModal.show}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                        />

                        <SmartTableSection
                            data={balancesList}
                            columns={columns}
                            actions={actions}
                            can={can}
                            pagination={pagination}
                            tableLoading={tableLoading}
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            searchPlaceholder="Search by employee id, date, year"
                            pageSize={pageSize}
                            onPageSizeChange={handlePageSizeChange}
                            onPageChange={handlePageChange}
                            company={company}
                            isNavigation={true}
                            onRowClick={recordActions.handleView}
                            title="Employee Leave Balances"
                            titleIcon="solar:wallet-money-broken"
                            className="mt-3"
                            emptyText="No leave balances found."
                            selectCompanyText="Select a company to load leave balances."
                        />
                    </Col>
                </Row>

                {/* Create Modal */}
                <CreateLeaveBalanceModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreate}
                    companies={companies}
                    preselectedCompany={company}
                    submitting={submitting}
                />

                {/* Bulk Carry Forward Modal */}
                <BulkCarryForwardModal
                    show={bulkCarryForwardModal.open}
                    onHide={bulkCarryForwardModal.hide}
                    onSubmit={handleBulkCarryForward}
                    companies={companies}
                    preselectedCompany={company}
                    preselectedYear={activeFilters?.year || ''}
                    submitting={bulkSubmitting}
                />

                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

export default LeaveBalancesPage;
