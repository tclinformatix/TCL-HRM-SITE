'use client';

import { useMemo, useState, useCallback, useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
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

import EmployeeEarlyPayoutsFilters from './components/EmployeeEarlyPayoutsFilters';
import CreateEarlyPayoutModal from './modals/CreateEarlyPayoutModal';
import { earlyPayoutApi } from './utils/earlyPayoutApi';
import { useEarlyPayoutTableConfig } from './hooks/useEarlyPayoutTableConfig';
import { consumeEarlyPayoutDraft } from '@/components/payroll/advance/earlyPayoutDraft';

const FEATURE_NAME = 'employee-payroll-payment-collection-request';

const EmployeeEarlyPayoutsPage = () => {
    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view',
        'create',
        'update',
        'delete',
        'submit',
        'audit-view-model',
    ]);

    // 2. Cascading Dropdown Schema
    const dropdownFields = useMemo(
        () => ({
            payroll_run: {
                dependsOn: 'company',
                apiKey: 'payroll_run',
                queryParamKey: 'payroll_run_id',
                responseKey: 'payroll_run',
                label: 'Payroll Run',
                valueKey: 'id',
                labelKey: (item) => `${item.run_name} (${item.pay_period__period_name || 'Period'})`,
            },
            employee: {
                dependsOn: 'payroll_run',
                apiKey: 'employee',
                queryParamKey: 'employee_id',
                responseKey: 'employee',
                label: 'Employee',
                valueKey: 'employee__employee_id',
                labelKey: (item) => {
                    const parts = [
                        item.employee__employee_first_name,
                        item.employee__employee_middle_name,
                        item.employee__employee_last_name,
                    ]
                        .filter(Boolean)
                        .map((s) => s.trim());
                    return `${item.employee__employee_id} - ${parts.join(' ')}`;
                },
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
        earlyPayoutApi.getUtils({ static: 'true' }).then((r) => r.companies || [])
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
        patchUrl,
    } = useDependencyDropdowns(
        earlyPayoutApi.getUtils,
        {
            company: { value: company, queryParamKey: 'company_id' },
            payroll_run: dropdownFields.payroll_run,
            employee: dropdownFields.employee,
            status: dropdownFields.status,
        },
        { defaultPageSize: 10 }
    );

    // 5. Paginated List Fetching
    const {
        dataList,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList,
    } = useFetchList(earlyPayoutApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: !initLoading,
    });

    // 6. Record Actions Orchestration
    const createModal = useModal();
    const [submittingCreate, setSubmittingCreate] = useState(false);
    const [prefill, setPrefill] = useState(null);

    // Arriving from Salary Advance Management with an approved payroll run: open
    // the request form pre-filled (not submitted), then drop the params so a
    // refresh does not reopen it.
    const searchParams = useSearchParams();
    const prefillHandledRef = useRef(false);
    useEffect(() => {
        if (prefillHandledRef.current || permissionsLoading || initLoading) return;
        const payrollRunId = searchParams.get('early_payout_run');
        if (!payrollRunId) return;
        prefillHandledRef.current = true;

        if (can.create) {
            const employeeId = searchParams.get('early_payout_employee') || '';
            const draft = consumeEarlyPayoutDraft({ payrollRunId, employeeId });
            setPrefill({
                payrollRunId,
                employeeId,
                reason: draft?.reason || searchParams.get('early_payout_reason') || '',
                remarks: draft?.remarks || searchParams.get('early_payout_remarks') || '',
            });
            createModal.show();
        } else if (can.view) {
            showToast('You do not have permission to create an early payout request.', 'danger');
        }
        patchUrl({}, ['early_payout_run', 'early_payout_employee', 'early_payout_reason', 'early_payout_remarks']);
    }, [permissionsLoading, initLoading, searchParams, can.create, can.view, createModal, patchUrl]);

    const hideCreateModal = () => {
        createModal.hide();
        setPrefill(null);
    };

    const recordActions = useRecordActions({
        modelName: 'Early Payout Request',
        basePath: '/salary/employee-early-payouts',
        selectedCompany: company,
        deleteApiFn: earlyPayoutApi.delete,
        historyApiFn: earlyPayoutApi.getHistory,
        modelHistoryApiFn: earlyPayoutApi.getHistory,
        onDeleteSuccess: () => fetchList(company, pageNo, pageSize, activeFilters),
    });

    const handleCreate = async (formData) => {
        setSubmittingCreate(true);
        try {
            const res = await earlyPayoutApi.create(formData);
            showToast('Early payout request created successfully.', 'success');
            hideCreateModal();
            const createdId = res?.id || res?.data?.id || res?.result?.id || res?.pk;
            if (createdId) {
                recordActions.handleView({ id: createdId });
            } else {
                fetchList(company, pageNo, pageSize, activeFilters);
            }
        } catch (err) {
            showToast(err.message || 'Failed to create early payout request.', 'danger');
        } finally {
            setSubmittingCreate(false);
        }
    };

    const { columns, actions } = useEarlyPayoutTableConfig({
        onView: recordActions.handleView,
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
                title="Employee Early Payouts"
            >
                <PageTitle title="Employee Early Payouts" />

                <Row>
                    <Col xl={12}>
                        <EmployeeEarlyPayoutsFilters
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
                            searchPlaceholder="Search by employee name, ID, payroll run name, pay period name"
                            pageSize={pageSize}
                            onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
                            onPageChange={(p) => patchUrl({ page: String(p) })}
                            company={company}
                            onRowClick={recordActions.handleView}
                        />
                    </Col>
                </Row>

                <CreateEarlyPayoutModal
                    show={createModal.open}
                    onHide={hideCreateModal}
                    onSubmit={handleCreate}
                    companies={companies}
                    preselectedCompany={company}
                    submitting={submittingCreate}
                    prefill={prefill}
                />

                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

export default EmployeeEarlyPayoutsPage;
