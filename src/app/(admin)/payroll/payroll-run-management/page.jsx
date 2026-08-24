'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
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

// Module Components
import PayrollRunFilters from './components/PayrollRunFilters';
import CostCenterAssignmentAlert from './components/CostCenterAssignmentAlert';
import CreatePayrollRunModal from './modals/CreatePayrollRunModal';
import AssignCostCentersModal from './modals/AssignCostCentersModal';
import ExportPayPeriodSummaryModal from './modals/ExportPayPeriodSummaryModal';
import { payrollRunApi } from './utils/payrollRunApi';
import { payrollCostCenterApi } from './utils/payrollCostCenterApi';
import { usePayrollRunTableConfig } from './hooks/usePayrollRunTableConfig';

const PayrollRunManagementPage = () => {
    const FEATURE_NAME = 'payroll-run-management';
    const router = useRouter();

    // 1. RBAC Permissions
    const customActions = useMemo(() => ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'approve', 'reject', 'export', 'excel_export'], []);
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, customActions);

    // 2. Cascading Dropdown Schema
    const dropdownFields = useMemo(() => ({
        location: {
            dependsOn: 'company',
            apiKey: 'location',
            queryParamKey: 'location_id',
            responseKey: 'locations',
            pageParam: 'locations_page',
            searchParam: 'location_search',
            label: 'Location',
            valueKey: 'id',
            labelKey: 'name',
        },
        pay_period: {
            dependsOn: 'company',
            apiKey: 'pay_period',
            queryParamKey: 'pay_period_id',
            responseKey: 'payperiods',
            pageParam: 'payperiods_page',
            searchParam: 'pay_period_search',
            label: 'Pay Period',
            valueKey: 'id',
            labelKey: 'period_name',
        },
        status: {
            apiKey: 'static',
            queryParamKey: 'status',
            responseKey: 'status',
            label: 'Status',
            valueKey: 'id',
            labelKey: 'name',
        },
        start_date: {
            queryParamKey: 'start_date',
            label: 'Start Date',
        },
        end_date: {
            queryParamKey: 'end_date',
            label: 'End Date',
        }
    }), []);

    // 3. Global Company Context
    const {
        companies,
        companyId: company,
        loading: initLoading,
        handleCompanyChange,
    } = useCompanyFilter(() => payrollRunApi.getUtils({ static: 'true' }).then((r) => r.companies || []));

    // 4. Cascading Dropdowns & URL Sync
    const {
        appliedFilters,
        fields,
        handleFilterChange: handleHookFilterChange,
        handleClearFilters,
        searchText,
        setSearchText,
        pageNo,
        pageSize,
        activeFilters,
        activeFilterCount,
        patchUrl,
    } = useDependencyDropdowns(
        payrollRunApi.getUtils,
        {
            company: { value: company, queryParamKey: 'company_id' },
            location: dropdownFields.location,
            pay_period: dropdownFields.pay_period,
            status: dropdownFields.status,
            start_date: dropdownFields.start_date,
            end_date: dropdownFields.end_date,
        },
        { defaultPageSize: 10 }
    );

    const handleFilterChange = useCallback((queryParamKey, value, selectedOption) => {
        if (queryParamKey === 'pay_period_id') {
            const payPeriodField = fields.find((f) => f.queryParamKey === 'pay_period_id');
            const option = selectedOption || payPeriodField?.options?.find((o) => String(o.value) === String(value));
            if (option && value) {
                patchUrl({
                    pay_period_id: value,
                    start_date: option.start_date || '',
                    end_date: option.end_date || '',
                    page: '1',
                });
                return;
            } else if (!value) {
                patchUrl({
                    pay_period_id: '',
                    start_date: '',
                    end_date: '',
                    page: '1',
                });
                return;
            }
        }
        handleHookFilterChange(queryParamKey, value);
    }, [fields, handleHookFilterChange, patchUrl]);

    // 5. Paginated List Fetching
    const {
        dataList: payrollRuns,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList,
    } = useFetchList(payrollRunApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: !initLoading,
    });

    // 6. Record Actions Orchestration
    const createModal = useModal();
    const exportPayPeriodModal = useModal();
    const recordActions = useRecordActions({
        modelName: 'Payroll Run',
        basePath: '/payroll/payroll-run-management',
        selectedCompany: company,
        deleteApiFn: payrollRunApi.delete,
        historyApiFn: payrollRunApi.getHistory,
        modelHistoryApiFn: payrollRunApi.getHistory,
        recordLabel: (row) => row?.run_name ? `${row.run_name} (${row.pay_period_name})` : `#${row.id}`,
        onDeleteSuccess: () => fetchList(company, pageNo, pageSize, activeFilters),
    });

    const { columns, actions } = usePayrollRunTableConfig({
        onView: recordActions.handleView,
        onHistory: recordActions.recordHistoryModal.show,
        onDelete: recordActions.deleteConfirmModal.show,
    });

    // 7. Payroll accounting readiness (ERP)
    // Payroll journal lines cannot be written without a cost centre per employee, so an
    // unassigned employee blocks the run from reaching the ledger. Check here rather than
    // letting it surface at approval or payment time.
    const assignCostCentersModal = useModal();
    const [accountingStatus, setAccountingStatus] = useState({
        loading: false, unassignedCount: 0, missingAccounts: [],
    });

    const refreshAccountingStatus = useCallback(async () => {
        if (!company) {
            setAccountingStatus({ loading: false, unassignedCount: 0, missingAccounts: [] });
            return;
        }
        setAccountingStatus((prev) => ({ ...prev, loading: true }));
        try {
            const res = await payrollCostCenterApi.getUnassigned(company);
            setAccountingStatus({
                loading: false,
                unassignedCount: res.count || 0,
                missingAccounts: [],
            });
        } catch {
            // A company with no payroll accounting config yet, or ERP unreachable. Neither
            // is worth a toast on a page whose main job is listing runs — the posting path
            // reports it with the detail needed to act on it.
            setAccountingStatus({ loading: false, unassignedCount: 0, missingAccounts: [] });
        }
    }, [company]);

    useEffect(() => { refreshAccountingStatus(); }, [refreshAccountingStatus]);

    const [submitting, setSubmitting] = useState(false);
    const handleCreate = async (data) => {
        setSubmitting(true);
        try {
            const res = await payrollRunApi.create(data);
            showToast('Payroll run created successfully.', 'success');
            createModal.hide();
            if (res && res.id) {
                router.push(`/payroll/payroll-run-management/${res.id}?company_id=${company}`);
            } else {
                fetchList(company, pageNo, pageSize, activeFilters);
            }
        } catch (err) {
            showToast(err.message || 'Failed to create payroll run.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || initLoading}
                subName="Payroll"
                title="Payroll Run Management"
            >
                <PageTitle title="Payroll Run Management" />

                <Row>
                    <Col xl={12}>
                        <PayrollRunFilters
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
                            can={can}
                            onExportPayPeriodClick={exportPayPeriodModal.show}
                            onCostCentersClick={assignCostCentersModal.show}
                            unassignedCostCentreCount={accountingStatus.unassignedCount}
                        />

                        <CostCenterAssignmentAlert
                            loading={accountingStatus.loading}
                            unassignedCount={accountingStatus.unassignedCount}
                            missingAccounts={accountingStatus.missingAccounts}
                            canAssign={can.create}
                            onAssignClick={assignCostCentersModal.show}
                        />

                        <SmartTableSection
                            data={payrollRuns}
                            columns={columns}
                            actions={actions}
                            can={can}
                            pagination={pagination}
                            tableLoading={tableLoading}
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            pageSize={pageSize}
                            onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
                            onPageChange={(p) => patchUrl({ page: String(p) })}
                            company={company}
                            onRowClick={recordActions.handleView}
                        />
                    </Col>
                </Row>

                <CreatePayrollRunModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreate}
                    companies={companies}
                    preselectedCompany={company}
                    submitting={submitting}
                />

                <AssignCostCentersModal
                    show={assignCostCentersModal.open}
                    onHide={assignCostCentersModal.hide}
                    companyReferenceId={company}
                    onAssigned={refreshAccountingStatus}
                />

                <ExportPayPeriodSummaryModal
                    show={exportPayPeriodModal.open}
                    onHide={exportPayPeriodModal.hide}
                    company={company}
                    payPeriodField={fields.find((f) => f.queryParamKey === 'pay_period_id')}
                    can={can}
                />

                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

export default PayrollRunManagementPage;