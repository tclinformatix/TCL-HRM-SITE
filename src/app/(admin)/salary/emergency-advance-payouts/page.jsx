'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useRouter } from 'next/navigation';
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
import { makeSelectionColumn } from '@/components/table/SelectionColumn';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import BulkDisburseModal from '@/components/accounting/BulkDisburseModal';
import PayrollDisbursementModal from '@/components/payroll/PayrollDisbursementModal';
import useRowSelection from '@/hooks/useRowSelection';
import usePayrollDisbursementPermissions from '@/hooks/usePayrollDisbursementPermissions';
import { advancePaymentSources } from '@/utils/paymentSourceApi';
import { bankAdviceApi } from '@/utils/bankAdviceApi';
import { showToast } from '@/utils/toast';
import { formatCurrency } from '@/utils/numberFormatter';
import { payrollDisbursementApi } from '@/app/(admin)/payroll/payroll-disbursement/utils/payrollDisbursementApi';
import { salaryAdvanceApi } from '@/app/(admin)/salary/salary-advance-management/utils/salaryAdvanceApi';

import EmergencyAdvancePayoutFilters from './components/EmergencyAdvancePayoutFilters';
import EmergencyRecordCards from './components/EmergencyRecordCards';
import EmergencySummaryStrip from './components/EmergencySummaryStrip';
import CreateEmergencyAdvancePayoutModal from './modals/CreateEmergencyAdvancePayoutModal';
import EditEmergencyAdvancePayoutModal from './modals/EditEmergencyAdvancePayoutModal';
import BulkStartAdvanceModal from './modals/BulkStartAdvanceModal';
import { emergencyAdvancePayoutApi, errorBody, errorText } from './utils/emergencyAdvancePayoutApi';
import { BULK_ACTIONS, NEXT_ACTION_META, NEXT_ACTION_SHORTCUTS } from './utils/emergencyMeta';
import {
    describeRowErrors, nextActionKey, partitionByNextStep, runIdsOf, toAdvanceDisburseRows,
    toAdvanceRaiseRows, toPayrollInitialAmounts, toPayrollRows,
} from './utils/bulkResolve';
import { useEmergencyAdvancePayoutTableConfig } from './hooks/useEmergencyAdvancePayoutTableConfig';

const FEATURE_NAME = 'emergency-advance-payout';
const BASE_PATH = '/salary/emergency-advance-payouts';

/**
 * Emergency Advance & Early Payouts — the register of "this employee needs money before
 * payday" requests, and the queue of what each one needs next.
 *
 * Recording moves no money. A request is resolved from its own page, by payroll
 * disbursement when the period's payroll is approved or by a salary advance when it is
 * not; the KPI strip and the Next Step column say which, and filter to it.
 */

const EmergencyAdvancePayoutsPage = () => {
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view',
        'create',
        'update',
        'delete',
        'resolve',
        'audit-view',
        'audit-view-model',
    ]);
    // Bulk resolving runs the real flows, so it needs their permissions too - as the record's
    // own page does.
    const { can: canDisburse } = usePayrollDisbursementPermissions();
    const { can: canAdvance } = useModulePermissions('salary-advance-management', ['create', 'disburse']);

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
            next_action: {
                dependsOn: 'company',
                apiKey: 'static',
                queryParamKey: 'next_action',
                responseKey: 'next_action',
                label: 'Next Step',
                valueKey: 'id',
                labelKey: 'name',
            },
            route: {
                dependsOn: 'company',
                apiKey: 'static',
                queryParamKey: 'route',
                responseKey: 'route',
                label: 'Resolved Through',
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

    const router = useRouter();
    const [summary, setSummary] = useState(null);
    const [summaryNonce, setSummaryNonce] = useState(0);
    const summaryKey = JSON.stringify({ company, ...activeFilters });
    useEffect(() => {
        if (!company || initLoading) return undefined;
        let alive = true;
        emergencyAdvancePayoutApi
            .getSummary({ company_id: company, ...activeFilters })
            .then((res) => alive && setSummary(res))
            .catch(() => alive && setSummary(null));
        return () => {
            alive = false;
        };
        // summaryKey carries company and every filter.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [summaryKey, initLoading, summaryNonce]);

    const refresh = () => {
        fetchList(company, pageNo, pageSize, activeFilters);
        setSummaryNonce((n) => n + 1);
    };

    const createModal = useModal();
    const editModal = useModal();
    const [editing, setEditing] = useState(null);
    const [submittingEdit, setSubmittingEdit] = useState(false);

    const recordActions = useRecordActions({
        modelName: 'Emergency Request',
        basePath: BASE_PATH,
        selectedCompany: company,
        deleteApiFn: emergencyAdvancePayoutApi.delete,
        historyApiFn: emergencyAdvancePayoutApi.getHistory,
        modelHistoryApiFn: emergencyAdvancePayoutApi.getHistory,
        onDeleteSuccess: refresh,
    });

    // Straight to the record: resolving it is the next thing anyone does with it.
    const handleSaved = (record) => {
        createModal.hide();
        if (Array.isArray(record?.created)) {
            showToast(`Recorded ${record.count} requests (${formatCurrency(record.total)}). The people who pay have been notified.`, 'success');
            refresh();
            return;
        }
        showToast('Recorded — waiting to be resolved. Nothing has been paid yet.', 'success');
        if (record?.id) router.push(`${BASE_PATH}/${record.id}?company_id=${company}`);
        else refresh();
    };

    // Straight into the step: the detail page opens that step's modal when it sees `open=`.
    const handleNextStep = (row, actionKey) => {
        const flag = NEXT_ACTION_SHORTCUTS[actionKey];
        if (!row?.id || !flag) return;
        router.push(`${BASE_PATH}/${row.id}?company=${company}&open=${flag}`);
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
        onNextStep: handleNextStep,
    });

    // ── Bulk resolve ─────────────────────────────────────────────────────────
    // Offered only while the Next Step filter names a step that can be taken for several
    // records at once; the filter is the action, and only rows on that step can be ticked.
    const bulkKey = appliedFilterValue(activeFilters, 'next_action');
    const bulkAction = BULK_ACTIONS[bulkKey] || null;
    const bulkAllowed = Boolean(bulkAction && can.resolve && {
        PAY_FROM_PAYROLL: canDisburse.markAsPay,
        START_ADVANCE: canAdvance.create,
        DISBURSE_ADVANCE: canAdvance.disburse,
    }[bulkKey]);

    const isBulkSelectable = useCallback((row) => nextActionKey(row?.next_action) === bulkKey, [bulkKey]);
    const selection = useRowSelection(dataList, isBulkSelectable);

    // Another step is another action: ticks made for the last one must not carry over.
    useEffect(() => {
        if (selection.active) selection.toggle();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [bulkKey]);

    const tableColumns = useMemo(
        () => selection.filterColumns([
            makeSelectionColumn(selection, { ineligibleTitle: bulkAction?.ineligibleTitle || '' }),
            ...columns,
        ]),
        [columns, selection, bulkAction],
    );

    // One payroll run is one voucher, and a bank advice is for one run.
    const selectedRunIds = runIdsOf(selection.validRows);
    const spansRuns = bulkKey === 'PAY_FROM_PAYROLL' && selectedRunIds.length > 1;

    const [bulkItems, setBulkItems] = useState([]);
    const [bulkBusy, setBulkBusy] = useState(false);
    const [bulkPayroll, setBulkPayroll] = useState({ runId: null, settings: null, advices: [] });
    const bulkPayrollModal = useModal();
    const bulkAdvanceModal = useModal();
    const bulkDisburseModal = useModal();

    const finishBulk = () => {
        selection.clear();
        refresh();
    };

    // The list row can be stale, so the modals are fed each record's live state.
    const startBulk = async () => {
        if (!bulkAction || !selection.validIds.length) return;
        setBulkBusy(true);
        try {
            const res = await emergencyAdvancePayoutApi.getBulkResolution(company, selection.validIds);
            const { current, stale } = partitionByNextStep(res?.results, bulkKey);
            const dropped = [...stale.map((item) => item.id), ...(res?.missing || [])];
            if (dropped.length) {
                showToast(`${dropped.map((id) => `#${id}`).join(', ')} no longer ${dropped.length === 1 ? 'needs' : 'need'} `
                    + `"${NEXT_ACTION_META[bulkKey].label}" and ${dropped.length === 1 ? 'was' : 'were'} left out.`, 'info');
            }
            if (!current.length) {
                refresh();
                return;
            }
            setBulkItems(current);
            if (bulkKey === 'PAY_FROM_PAYROLL') {
                const runIds = [...new Set(current.map((item) => item.resolution?.payroll?.run?.id).filter(Boolean))];
                if (runIds.length !== 1) {
                    showToast('The selected requests are in more than one payroll run. Filter by one pay period to pay them together.', 'warning');
                    return;
                }
                const [settings, adviceData] = await Promise.all([
                    payrollDisbursementApi.settings(company).catch(() => null),
                    bankAdviceApi.list({ payroll_run_id: runIds[0] }).catch(() => []),
                ]);
                setBulkPayroll({ runId: runIds[0], settings, advices: Array.isArray(adviceData) ? adviceData : [] });
                bulkPayrollModal.show();
            } else if (bulkKey === 'START_ADVANCE') {
                bulkAdvanceModal.show();
            } else {
                bulkDisburseModal.show();
            }
        } catch (err) {
            showToast(errorText(err, 'Could not load the selected requests.'), 'danger');
        } finally {
            setBulkBusy(false);
        }
    };

    const payBulkFromPayroll = async (payload) => {
        setBulkBusy(true);
        try {
            const res = await emergencyAdvancePayoutApi.bulkResolveViaPayroll({
                ...payload, ids: bulkItems.map((item) => item.id),
            });
            showToast(`Paid ${res.count} request${res.count === 1 ? '' : 's'} from ${res.payroll_run} `
                + `(${formatCurrency(res.total)}) on one voucher.`, 'success');
            bulkPayrollModal.hide();
            finishBulk();
        } catch (err) {
            const { rows } = errorBody(err);
            const message = errorText(err, 'The payment did not go through. Nothing was paid.');
            showToast(rows?.length ? `${message} ${describeRowErrors(rows)}` : message, 'danger');
        } finally {
            setBulkBusy(false);
        }
    };

    const bulkPayrollRows = useMemo(() => toPayrollRows(bulkItems), [bulkItems]);
    const bulkPayrollAmounts = useMemo(() => toPayrollInitialAmounts(bulkItems), [bulkItems]);
    const bulkRaiseRows = useMemo(() => toAdvanceRaiseRows(bulkItems), [bulkItems]);
    const bulkDisburseRows = useMemo(() => toAdvanceDisburseRows(bulkItems), [bulkItems]);

    const bulkSearchActions = company && bulkAllowed ? (
        <AppButton
            variant={selection.active ? 'danger' : 'outline-primary'}
            icon={selection.active ? 'solar:close-circle-broken' : 'solar:checklist-minimalistic-broken'}
            onClick={selection.toggle}
        >
            {selection.active ? 'Cancel Selection' : bulkAction.selectLabel}
        </AppButton>
    ) : null;

    const bulkActionsSection = bulkAllowed && selection.active ? (
        <div className="d-flex align-items-center gap-2 flex-wrap">
            <span className="fs-13 text-muted">
                {selection.validIds.length} request{selection.validIds.length === 1 ? '' : 's'} selected
            </span>
            {spansRuns && (
                <span className="fs-12 text-warning-emphasis d-inline-flex align-items-center gap-1">
                    <IconifyIcon icon="solar:danger-triangle-broken" />
                    These are in {selectedRunIds.length} payroll runs. Filter by one pay period to pay them together.
                </span>
            )}
            <AppButton
                variant={bulkAction.variant}
                icon={bulkAction.icon}
                onClick={startBulk}
                loading={bulkBusy}
                disabled={!selection.validIds.length || spansRuns}
            >
                {bulkAction.actionLabel}
            </AppButton>
        </div>
    ) : null;

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || initLoading}
                subName="Salary Advance"
                title="Emergency Advance & Early Payouts"
            >
                <PageTitle
                    title="Emergency Advance & Early Payouts"
                    subtitle="Record who needs money before payday, then resolve it through payroll or a salary advance."
                />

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
                            onOpenReports={() => router.push(`${BASE_PATH}/reports?company=${company}&report=emergency-payout-register`)}
                        />

                        {company && (
                            <EmergencySummaryStrip
                                summary={summary}
                                activeStatus={appliedFilterValue(activeFilters, 'status')}
                                activeNextAction={appliedFilterValue(activeFilters, 'next_action')}
                                onFilter={(filter) => patchUrl({ ...filter, page: '1' })}
                            />
                        )}

                        <div className="d-none d-md-block">
                        <SmartTableSection
                            data={dataList}
                            columns={tableColumns}
                            actions={actions}
                            can={can}
                            pagination={pagination}
                            tableLoading={tableLoading}
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            searchPlaceholder="Search by employee name, ID, pay period, reason or #record"
                            pageSize={pageSize}
                            onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
                            onPageChange={(p) => patchUrl({ page: String(p) })}
                            company={company}
                            onRowClick={recordActions.handleView}
                            title="Emergency Requests"
                            titleIcon="solar:hand-money-broken"
                            searchActions={bulkSearchActions}
                            bulkActionsSection={bulkActionsSection}
                        />
                        </div>

                        {/* Phones: cards instead of a sideways-scrolling table, same server paging. */}
                        <div className="d-md-none">
                            <input
                                type="search"
                                className="form-control mb-2"
                                placeholder="Search name, ID, period, #record"
                                value={searchText}
                                onChange={(e) => setSearchText(e.target.value)}
                            />
                            <EmergencyRecordCards
                                data={dataList}
                                loading={tableLoading}
                                onOpen={recordActions.handleView}
                                onNextStep={handleNextStep}
                            />
                            {pagination?.totalPage > 1 && (
                                <div className="d-flex justify-content-between align-items-center mt-2 fs-13">
                                    <button
                                        type="button"
                                        className="btn btn-sm btn-soft-secondary"
                                        disabled={Number(pageNo) <= 1}
                                        onClick={() => patchUrl({ page: String(Number(pageNo) - 1) })}
                                    >
                                        Previous
                                    </button>
                                    <span className="text-muted">Page {pageNo} of {pagination.totalPage}</span>
                                    <button
                                        type="button"
                                        className="btn btn-sm btn-soft-primary"
                                        disabled={Number(pageNo) >= pagination.totalPage}
                                        onClick={() => patchUrl({ page: String(Number(pageNo) + 1) })}
                                    >
                                        Next
                                    </button>
                                </div>
                            )}
                        </div>
                    </Col>
                </Row>

                <CreateEmergencyAdvancePayoutModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    companies={companies}
                    preselectedCompany={company}
                    onSaved={handleSaved}
                />

                <EditEmergencyAdvancePayoutModal
                    show={editModal.open}
                    onHide={editModal.hide}
                    onSubmit={handleEditSubmit}
                    record={editing}
                    submitting={submittingEdit}
                />

                <PayrollDisbursementModal
                    show={bulkPayrollModal.open}
                    onHide={bulkPayrollModal.hide}
                    onSubmit={payBulkFromPayroll}
                    submitting={bulkBusy}
                    title={`Pay ${bulkPayrollRows.length} Emergency Request${bulkPayrollRows.length === 1 ? '' : 's'} from Payroll`}
                    employees={bulkPayrollRows}
                    roster={bulkPayrollRows}
                    initialSelection={bulkPayrollRows.map((row) => row.id)}
                    initialAmounts={bulkPayrollAmounts}
                    lockSelection
                    companyId={company}
                    settings={bulkPayroll.settings}
                    advices={bulkPayroll.advices}
                />

                <BulkStartAdvanceModal
                    show={bulkAdvanceModal.open}
                    onHide={bulkAdvanceModal.hide}
                    rows={bulkRaiseRows}
                    onRaise={emergencyAdvancePayoutApi.bulkStartAdvance}
                    onFinished={finishBulk}
                />

                <BulkDisburseModal
                    show={bulkDisburseModal.open}
                    onHide={bulkDisburseModal.hide}
                    rows={bulkDisburseRows}
                    onDisburseBatch={salaryAdvanceApi.disburseBatch}
                    sources={advancePaymentSources}
                    companyId={company}
                    noun="advance"
                    title="Disburse Selected Emergency Advances"
                    defaultMethod="CASH"
                    chooseChequePage
                    allowPartial
                    recoveryNote="Payroll recovers what has been disbursed so far, from each advance's recovery period on."
                    onFinished={finishBulk}
                />

                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

const appliedFilterValue = (filters, key) => (filters && filters[key]) || '';

export default EmergencyAdvancePayoutsPage;
