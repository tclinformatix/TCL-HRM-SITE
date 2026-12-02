'use client';

import { useEffect, useMemo, useState } from 'react';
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
import { showToast } from '@/utils/toast';
import { formatCurrency } from '@/utils/numberFormatter';

import EmergencyAdvancePayoutFilters from './components/EmergencyAdvancePayoutFilters';
import EmergencyRecordCards from './components/EmergencyRecordCards';
import EmergencySummaryStrip from './components/EmergencySummaryStrip';
import CreateEmergencyAdvancePayoutModal from './modals/CreateEmergencyAdvancePayoutModal';
import EditEmergencyAdvancePayoutModal from './modals/EditEmergencyAdvancePayoutModal';
import { emergencyAdvancePayoutApi } from './utils/emergencyAdvancePayoutApi';
import { NEXT_ACTION_SHORTCUTS } from './utils/emergencyMeta';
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
                            columns={columns}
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

                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

const appliedFilterValue = (filters, key) => (filters && filters[key]) || '';

export default EmergencyAdvancePayoutsPage;
