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
import KpiTile from '@/components/ui/KpiTile';
import usePayrollDisbursementPermissions from '@/hooks/usePayrollDisbursementPermissions';
import { formatCurrency } from '@/utils/numberFormatter';
import { showToast } from '@/utils/toast';

// Module Components
import PayrollRunFilters from './components/PayrollRunFilters';
import CostCenterAssignmentAlert from './components/CostCenterAssignmentAlert';
import CreatePayrollRunModal from './modals/CreatePayrollRunModal';
import AssignCostCentersModal from './modals/AssignCostCentersModal';
import ExportPayPeriodSummaryModal from './modals/ExportPayPeriodSummaryModal';
import SimulatePayrollModal from './modals/SimulatePayrollModal';
import { payrollRunApi } from './utils/payrollRunApi';
import { payrollCostCenterApi } from './utils/payrollCostCenterApi';
import { usePayrollRunTableConfig } from './hooks/usePayrollRunTableConfig';

/**
 * The run's life as a strip of clickable stages. Clicking one filters the table to it;
 * clicking it again clears the filter. APPROVED reads "Awaiting Pay" because that is what
 * an approved run is waiting for.
 */
const PIPELINE = [
    { status: 'DRAFT', label: 'Draft', icon: 'solar:document-add-broken', variant: 'secondary' },
    { status: 'CALCULATED', label: 'Calculated', icon: 'solar:calculator-broken', variant: 'info' },
    { status: 'FINALIZED', label: 'Finalized', icon: 'solar:check-read-broken', variant: 'primary' },
    { status: 'APPROVED', label: 'Awaiting Pay', icon: 'solar:card-send-broken', variant: 'warning' },
    { status: 'PAID', label: 'Paid', icon: 'solar:wallet-money-broken', variant: 'success' },
];

const PayrollRunManagementPage = () => {
    const FEATURE_NAME = 'payroll-run-management';
    const router = useRouter();

    // 1. RBAC Permissions
    const customActions = useMemo(() => ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'approve', 'reject', 'export', 'excel_export', 'simulate'], []);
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
    const simulateModal = useModal();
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

    // Paying lives on the Payroll Disbursement page; an approved row links straight to it
    // for anyone allowed to pay (run management's mark-as-pay, or the page's own grant).
    const { can: disbursementCan } = usePayrollDisbursementPermissions();
    const openDisbursement = useCallback((row) => {
        router.push(`/payroll/payroll-disbursement/${row.id}?company_id=${company}`);
    }, [router, company]);

    const { columns, actions } = usePayrollRunTableConfig({
        onView: recordActions.handleView,
        onHistory: recordActions.recordHistoryModal.show,
        onDelete: recordActions.deleteConfirmModal.show,
        onDisburse: disbursementCan.markAsPay ? openDisbursement : null,
    });

    // ── Pipeline strip ────────────────────────────────────────────────────────
    // Counts every status under the other filters, so the strip still shows the whole
    // picture while the table is narrowed to one stage.
    const activeStatus = activeFilters?.status || '';
    // Keyed by value, not identity: activeFilters is a new object on every render (the
    // dropdown config above is an inline literal), and depending on it directly refetched
    // the summary after every render — including the one its own response caused.
    const summaryFiltersStr = useMemo(() => {
        const { status: _ignored, ...rest } = activeFilters || {};
        return JSON.stringify(rest);
    }, [activeFilters]);
    const [statusSummary, setStatusSummary] = useState(null);
    useEffect(() => {
        if (!company || initLoading) return undefined;
        let cancelled = false;
        payrollRunApi.statusSummary({ company_id: company, ...JSON.parse(summaryFiltersStr) })
            .then((data) => { if (!cancelled) setStatusSummary(data); })
            .catch(() => { if (!cancelled) setStatusSummary(null); });
        return () => { cancelled = true; };
    }, [company, initLoading, summaryFiltersStr]);

    const toggleStatus = useCallback((status) => {
        handleFilterChange('status', activeStatus === status ? '' : status);
    }, [activeStatus, handleFilterChange]);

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

                {company && (
                    <Row className="g-2 mb-3">
                        {PIPELINE.map((stage) => {
                            const entry = statusSummary?.statuses?.[stage.status];
                            const selected = activeStatus === stage.status;
                            return (
                                <Col xs={6} md={4} xl key={stage.status}>
                                    <KpiTile
                                        label={stage.label}
                                        value={entry?.count ?? 0}
                                        icon={stage.icon}
                                        variant={stage.variant}
                                        sub={formatCurrency(entry?.net || 0)}
                                        onClick={() => toggleStatus(stage.status)}
                                        title={selected ? 'Showing only this stage — click to clear' : `Show ${stage.label.toLowerCase()} runs`}
                                        className={selected ? `border-${stage.variant} border-2 shadow-sm` : ''}
                                    />
                                </Col>
                            );
                        })}
                        <Col xs={12} md={4} xl>
                            <KpiTile
                                label="All Runs"
                                value={statusSummary?.total_count ?? 0}
                                icon="solar:layers-minimalistic-broken"
                                variant="dark"
                                sub={`${formatCurrency(statusSummary?.total_net || 0)} net`}
                                onClick={activeStatus ? () => toggleStatus(activeStatus) : undefined}
                                title={activeStatus ? 'Clear the stage filter' : undefined}
                            />
                        </Col>
                    </Row>
                )}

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
                            onSimulateClick={can.simulate ? simulateModal.show : null}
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
                            title="Payroll Runs"
                            titleIcon="solar:bill-list-broken"
                            emptyText={activeStatus
                                ? 'No run is at this stage under the current filters.'
                                : 'No payroll runs match these filters.'}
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

                <SimulatePayrollModal
                    show={simulateModal.open}
                    onHide={simulateModal.hide}
                    companies={companies}
                    companyId={company}
                />

                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

export default PayrollRunManagementPage;