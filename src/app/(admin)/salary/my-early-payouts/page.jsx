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

import MyEarlyPayoutsFilters from './components/MyEarlyPayoutsFilters';
import CreateMyEarlyPayoutModal from './modals/CreateMyEarlyPayoutModal';
import { myEarlyPayoutApi } from './utils/myEarlyPayoutApi';
import { useMyEarlyPayoutTableConfig } from './hooks/useMyEarlyPayoutTableConfig';

const FEATURE_NAME = 'my-payroll-payment-collection';

const MyEarlyPayoutsPage = () => {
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
        myEarlyPayoutApi.getUtils({ static: 'true' }).then((r) => r.companies || [])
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
        myEarlyPayoutApi.getUtils,
        {
            company: { value: company, queryParamKey: 'company_id' },
            payroll_run: dropdownFields.payroll_run,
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
    } = useFetchList(myEarlyPayoutApi.get, {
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

    // Arriving from My Advances with an approved payroll run: open the request
    // form pre-filled (not submitted), then drop the params so a refresh does
    // not reopen it.
    const searchParams = useSearchParams();
    const prefillHandledRef = useRef(false);
    useEffect(() => {
        if (prefillHandledRef.current || permissionsLoading || initLoading) return;
        const payrollRunId = searchParams.get('early_payout_run');
        if (!payrollRunId) return;
        prefillHandledRef.current = true;

        if (can.create) {
            setPrefill({
                payrollRunId,
                reason: searchParams.get('early_payout_reason') || '',
                remarks: searchParams.get('early_payout_remarks') || '',
            });
            createModal.show();
        } else if (can.view) {
            showToast('You do not have permission to request an early payout.', 'danger');
        }
        patchUrl({}, ['early_payout_run', 'early_payout_reason', 'early_payout_remarks']);
    }, [permissionsLoading, initLoading, searchParams, can.create, can.view, createModal, patchUrl]);

    const hideCreateModal = () => {
        createModal.hide();
        setPrefill(null);
    };

    const recordActions = useRecordActions({
        modelName: 'Early Payout Request',
        basePath: '/salary/my-early-payouts',
        selectedCompany: company,
        deleteApiFn: myEarlyPayoutApi.delete,
        historyApiFn: myEarlyPayoutApi.getHistory,
        modelHistoryApiFn: myEarlyPayoutApi.getHistory,
        onDeleteSuccess: () => fetchList(company, pageNo, pageSize, activeFilters),
    });

    const handleCreate = async (formData) => {
        setSubmittingCreate(true);
        try {
            const res = await myEarlyPayoutApi.create(formData);
            showToast('Early payout request submitted successfully.', 'success');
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

    const { columns, actions } = useMyEarlyPayoutTableConfig({
        onView: recordActions.handleView,
    });

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || initLoading}
                subName="Salary Advance"
                title="My Early Payouts"
            >
                <PageTitle title="My Early Payouts" />

                <Row>
                    <Col xl={12}>
                        <MyEarlyPayoutsFilters
                            companyOptions={companies}
                            company={company}
                            onCompanyChange={handleCompanyChange}
                            fields={fields}
                            onFilterChange={handleFilterChange}
                            onReset={handleClearFilters}
                            onCreate={createModal.show}
                            onHistory={recordActions.modelHistoryModal.show}
                            canCreate={can.create}
                            canAuditViewModel={can.auditViewModel}
                            activeFilterCount={activeFilterCount}
                        />
                    </Col>

                    <Col xl={12}>
                        <SmartTableSection
                            title="My Early Payout Requests"
                            data={dataList}
                            columns={columns}
                            actions={actions}
                            loading={tableLoading}
                            pagination={pagination}
                            page={pageNo}
                            pageSize={pageSize}
                            onPageChange={(newPage) => patchUrl({ page: newPage })}
                            onPageSizeChange={(newPageSize) => patchUrl({ page_size: newPageSize, page: 1 })}
                            search={searchText}
                            onSearchChange={setSearchText}
                            searchPlaceholder="Search by payroll run name, pay period name..."
                            onCreate={createModal.show}
                            createButtonText="Request Early Payout"
                            showCreateButton={can.create}
                            onRowClick={recordActions.handleView}
                        />
                    </Col>
                </Row>

                {/* Create Request Modal */}
                <CreateMyEarlyPayoutModal
                    show={createModal.open}
                    onHide={hideCreateModal}
                    onSubmit={handleCreate}
                    companies={companies}
                    preselectedCompany={company}
                    submitting={submittingCreate}
                    prefill={prefill}
                />

                {/* Standard Record Actions Modals */}
                <ModuleActionModals
                    actions={recordActions}
                    selectedCompany={company}
                />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

export default MyEarlyPayoutsPage;
