'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Col, Row } from 'react-bootstrap';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import { useRouter } from 'next/navigation';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import PageTitle from '@/components/ui/PageTitle';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';
import SmartTableSection from '@/components/table/SmartTableSection';
import { showToast } from '@/utils/toast';
import AppButton from '@/components/ui/AppButton';

// Global Hooks
import { useModal } from '@/hooks/useModalView';
import useFetchList from '@/hooks/useFetchList';
import useCompanyFilter from '@/hooks/useCompanyFilter';
import useModulePermissions from '@/hooks/useModulePermissions';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions';

// Module Components
import SalaryAdvanceFilters from './components/SalaryAdvanceFilters';
import BorrowingDashboardSection, { BORROWING_MODULES } from '@/components/borrowing/BorrowingDashboardSection';
import PayPeriodStatistics from './components/PayPeriodStatistics';
import AnalyticsButton from '@/components/ui/AnalyticsButton';
import SmoothCollapse from '@/components/ui/SmoothCollapse';
import { salaryAdvanceApi } from './utils/salaryAdvanceApi';
import { useSalaryAdvanceTableConfig } from './hooks/useSalaryAdvanceTableConfig';

// Extracted Modals
import CreateSalaryAdvanceModal from './modals/CreateSalaryAdvanceModal';
import BulkDisburseModal from '@/components/accounting/BulkDisburseModal';
import useRowSelection from '@/hooks/useRowSelection';
import { makeSelectionColumn } from '@/components/table/SelectionColumn';
import { advancePaymentSources } from '@/utils/paymentSourceApi';

const SalaryAdvanceManagementPage = () => {
    const FEATURE_NAME = 'salary-advance-management';
    const router = useRouter();

    // 1. RBAC Permissions
    const customActions = useMemo(() => ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'approve', 'reject', 'export', 'excel_export', 'disburse'], []);
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, customActions);

    // 2. Cascading Dropdown Schema
    const dropdownFields = useMemo(() => ({
        employee: {
            dependsOn: 'company',
            apiKey: 'employee',
            queryParamKey: 'employee_id',
            responseKey: 'employees',
            searchParam: 'employee_search',
            pageParam: 'employees_page',
            label: 'Employee',
            valueKey: 'employee_id',
            labelKey: (emp) => [emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name].filter(Boolean).join(' ') + ' (' + emp.employee_id + ')',
        },
        status: {
            apiKey: 'static',
            responseKey: 'status',
            queryParamKey: 'status',
            label: 'Status',
            valueKey: 'id',
            labelKey: 'name',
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
    } = useCompanyFilter(() => salaryAdvanceApi.getUtils({ static: 'true' }).then((r) => r.companies || []));

    // 5. Cascading Dropdowns & URL Sync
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
        handlePageChange,
        handlePageSizeChange,
    } = useDependencyDropdowns(
        salaryAdvanceApi.getUtils,
        {
            company: { value: company, queryParamKey: 'company_id' },
            employee: dropdownFields.employee,
            status: dropdownFields.status,
            pay_period: dropdownFields.pay_period,
            start_date: dropdownFields.start_date,
            end_date: dropdownFields.end_date,
        },
        { defaultPageSize: 10 }
    );

    const handleFilterChange = useCallback((queryParamKey, value, selectedOption) => {
        if (queryParamKey === 'pay_period_id') {
            const payPeriodField = fields.find((f) => f.queryParamKey === 'pay_period_id');
            const option = selectedOption || payPeriodField?.options?.find((o) => String(o.value) === String(value));
            if (option) {
                patchUrl({
                    pay_period_id: value,
                    start_date: option.start_date || '',
                    end_date: option.end_date || '',
                    page: '1',
                });
            } else {
                patchUrl({
                    pay_period_id: '',
                    start_date: '',
                    end_date: '',
                    page: '1',
                });
            }
        } else {
            handleHookFilterChange(queryParamKey, value);
        }
    }, [fields, handleHookFilterChange, patchUrl]);

    // 5.5 Statistics Fetching
    const [showOverview, setShowOverview] = useState(false);
    const [showStats, setShowStats] = useState(false);
    const [statistics, setStatistics] = useState(null);
    const [statsLoading, setStatsLoading] = useState(false);

    const fetchStatistics = useCallback(async () => {
        if (!company) {
            setStatistics(null);
            return;
        }
        setStatsLoading(true);
        try {
            const data = await salaryAdvanceApi.getCompanyStatistics({
                companyId: company,
                start_date: activeFilters.start_date || null,
                end_date: activeFilters.end_date || null,
                pay_period_id: activeFilters.pay_period_id || null,
            });
            setStatistics(data);
        } catch (err) {
            console.error('Failed to fetch statistics:', err);
        } finally {
            setStatsLoading(false);
        }
    }, [company, activeFilters.start_date, activeFilters.end_date, activeFilters.pay_period_id]);

    const hasPayPeriod = Boolean(activeFilters.pay_period_id);

    useEffect(() => {
        if (showStats && hasPayPeriod) {
            fetchStatistics();
        }
    }, [fetchStatistics, showStats, hasPayPeriod]);

    // 4. Global Record History Actions & Page-Level Delete
    const recordActions = useRecordActions({
        modelName: 'Salary Advance',
        basePath: '/salary/salary-advance-management',
        selectedCompany: company,
        deleteApiFn: salaryAdvanceApi.delete,
        historyApiFn: salaryAdvanceApi.getHistory,
        modelHistoryApiFn: salaryAdvanceApi.getHistory,
        recordLabel: (row) => row?.employee_name ? `${row.employee_name} (${row.employee_id})` : `#${row.id}`,
        onDeleteSuccess: () => {
            fetchSalaryAdvances();
            if (showStats) {
                fetchStatistics();
            }
        }
    });

    // 6. Paginated List Fetching
    const {
        dataList: salaryAdvances,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList: fetchSalaryAdvances,
    } = useFetchList(salaryAdvanceApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: {
            status: activeFilters.status || undefined,
            employeeId: activeFilters.employee_id || undefined,
            pay_period_id: activeFilters.pay_period_id || undefined,
            start_date: activeFilters.start_date || undefined,
            end_date: activeFilters.end_date || undefined,
            search: activeFilters.search || undefined,
        },
        passAsObject: true,
        autoFetch: !initLoading,
        errorMessage: 'Failed to fetch salary advances.',
    });

    // 7. States for local data and modals
    const [submitting, setSubmitting] = useState(false);
    const [formErrors, setFormErrors] = useState({});

    // Modal controllers
    const createModal = useModal();

    // 8. CRUD Form and Action Handlers
    const handleCreate = async (formData) => {
        setSubmitting(true);
        setFormErrors({});
        try {
            const res = await salaryAdvanceApi.create(formData);
            showToast('Salary advance created successfully.', 'success');
            createModal.hide();
            if (res && res.id) {
                router.push(`/salary/salary-advance-management/${res.id}?company_id=${company}`);
            } else {
                fetchSalaryAdvances();
                if (showStats) {
                    fetchStatistics();
                }
            }
        } catch (err) {
            showToast(err.message || 'Failed to create salary advance.', 'danger');
            try {
                const parsed = JSON.parse(err.message);
                if (parsed && typeof parsed === 'object') {
                    setFormErrors(parsed);
                }
            } catch (e) { }
        } finally {
            setSubmitting(false);
        }
    };

    const handleViewRepaymentAdvance = useCallback((record) => {
        if (record && record.advance_id) {
            router.push(`/salary/salary-advance-management/${record.advance_id}?company_id=${company}`);
        }
    }, [router, company]);

    // 9. Table configuration hook mapping
    const { columns, actions } = useSalaryAdvanceTableConfig({
        onView: recordActions.handleView,
        onDelete: recordActions.deleteConfirmModal.show,
        onHistory: recordActions.recordHistoryModal.show,
    });

    // ── Bulk disburse ─────────────────────────────────────────────────────
    // APPROVED only. Unlike a loan an advance is paid out in one go, so DISBURSED means
    // there is nothing left — and the legacy PAID status means it was never disbursed
    // through this module at all, which is a backfill question rather than a payment one.
    const isDisbursable = useCallback(
        (row) => String(row?.status || '').toUpperCase() === 'APPROVED', []);
    const selection = useRowSelection(salaryAdvances, isDisbursable);
    const bulkDisburseModal = useModal();

    const selectionColumns = useMemo(
        () => selection.filterColumns([
            makeSelectionColumn(selection, {
                ineligibleTitle: 'Only an approved advance can be disbursed.',
            }),
            ...columns,
        ]),
        [columns, selection],
    );

    const bulkRows = useMemo(
        () => selection.validRows.map((row) => ({
            id: row.id,
            employeeName: row.employee_details?.employee_full_name || '—',
            employeeId: row.employee_details?.employee_id || '',
            outstanding: row.advance_amount,
        })),
        [selection.validRows],
    );

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || initLoading}
                subName="Payroll Services"
                title="Salary Advance Management"
            >
                <PageTitle title="Salary Advance Management" />

                {/* Filters & Table Container */}
                <Row>
                    <Col xl={12}>
                        <SalaryAdvanceFilters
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
                            canExport={can.export}
                            onExportClick={() => router.push(`/salary/salary-advance-reports${company ? `?company=${company}` : ''}`)}
                            preActions={
                                <>
                                    <AnalyticsButton
                                        show={showOverview}
                                        onClick={() => setShowOverview((prev) => !prev)}
                                        label="Advance Overview"
                                        icon="solar:chart-square-bold"
                                    />
                                    {hasPayPeriod && (
                                        <AnalyticsButton
                                            show={showStats}
                                            onClick={() => setShowStats((prev) => !prev)}
                                            label="Pay Period Detail"
                                            icon="solar:calculator-bold-duotone"
                                        />
                                    )}
                                </>
                            }
                        />

                        {company && (
                            <SmoothCollapse in={showOverview}>
                                <div className="mb-3">
                                    <BorrowingDashboardSection
                                        moduleConfig={BORROWING_MODULES.SALARY_ADVANCE}
                                        company={company}
                                        isOpen={true}
                                        onClose={() => setShowOverview(false)}
                                    />
                                </div>
                            </SmoothCollapse>
                        )}

                        <SmoothCollapse in={showStats && hasPayPeriod}>
                            <div className="mb-3">
                                <PayPeriodStatistics
                                    statistics={statistics?.pay_period}
                                    loading={statsLoading}
                                    onView={handleViewRepaymentAdvance}
                                    onClose={() => setShowStats(false)}
                                />
                            </div>
                        </SmoothCollapse>

                        <SmartTableSection
                            data={salaryAdvances}
                            columns={selectionColumns}
                            actions={actions}
                            can={can}
                            pagination={pagination}
                            tableLoading={tableLoading}
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            searchPlaceholder="Search by employee id, employee name"
                            pageSize={pageSize}
                            onPageSizeChange={handlePageSizeChange}
                            onPageChange={handlePageChange}
                            company={company}
                            onRowClick={recordActions.handleView}
                            title="Salary Advances"
                            titleIcon="solar:money-bag-broken"
                            className="mt-3"
                            searchActions={
                                company && can.disburse ? (
                                    <AppButton
                                        variant={selection.active ? 'danger' : 'outline-primary'}
                                        icon={selection.active
                                            ? 'solar:close-circle-broken'
                                            : 'solar:checklist-minimalistic-broken'}
                                        onClick={selection.toggle}>
                                        {selection.active ? 'Cancel Selection' : 'Select to Disburse'}
                                    </AppButton>
                                ) : null
                            }
                            bulkActionsSection={
                                selection.active ? (
                                    <div className="d-flex align-items-center gap-2 flex-wrap">
                                        <span className="fs-13 text-muted">
                                            {selection.validIds.length} advance
                                            {selection.validIds.length === 1 ? '' : 's'} selected
                                        </span>
                                        <AppButton
                                            variant="success"
                                            icon="solar:card-send-broken"
                                            onClick={bulkDisburseModal.show}
                                            disabled={!selection.validIds.length}>
                                            Disburse Selected
                                        </AppButton>
                                    </div>
                                ) : null
                            }
                        />
                    </Col>
                </Row>

                {/* Modals orchestration */}
                <BulkDisburseModal
                    show={bulkDisburseModal.open}
                    onHide={bulkDisburseModal.hide}
                    rows={bulkRows}
                    onDisburseBatch={salaryAdvanceApi.disburseBatch}
                    sources={advancePaymentSources}
                    companyId={company}
                    noun="advance"
                    title="Disburse Selected Advances"
                    onFinished={() => {
                        selection.clear();
                        fetchSalaryAdvances();
                    }}
                />

                <CreateSalaryAdvanceModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreate}
                    companies={companies}
                    preselectedCompany={company}
                    submitting={submitting}
                    formErrors={formErrors}
                />


                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

export default SalaryAdvanceManagementPage;