'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Col, Row } from 'react-bootstrap';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import { useRouter } from 'next/navigation';
import PageTitle from '@/components/ui/PageTitle';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';
import SmartTableSection from '@/components/table/SmartTableSection';
import { showToast } from '@/utils/toast';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';

// Global Hooks
import { useModal } from '@/hooks/useModalView';
import useFetchList from '@/hooks/useFetchList';
import useCompanyFilter from '@/hooks/useCompanyFilter';
import useModulePermissions from '@/hooks/useModulePermissions';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions';

// Module Components
import LoanFilters from './components/LoanFilters';
import BorrowingDashboardSection, { BORROWING_MODULES } from '@/components/borrowing/BorrowingDashboardSection';
import PayPeriodStatistics from './components/PayPeriodStatistics';
import AnalyticsButton from '@/components/ui/AnalyticsButton';
import SmoothCollapse from '@/components/ui/SmoothCollapse';
import { loanApi } from './utils/loanApi';
import { useLoanTableConfig } from './hooks/useLoanTableConfig';

// Extracted Modals
import CreateLoanModal from './modals/CreateLoanModal';
import BulkDisburseModal from '@/components/accounting/BulkDisburseModal';
import useRowSelection from '@/hooks/useRowSelection';
import { makeSelectionColumn } from '@/components/table/SelectionColumn';
import { loanPaymentSources } from '@/utils/paymentSourceApi';

const LoanManagementPage = () => {
    const FEATURE_NAME = 'loan-management';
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
        loan_type: {
            dependsOn: 'company',
            apiKey: 'loan_type',
            queryParamKey: 'loan_type_id',
            responseKey: 'loan_types',
            label: 'Loan Type',
            valueKey: 'id',
            labelKey: (type) => `${type.loan_name} (${type.loan_code})`,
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
    } = useCompanyFilter(() => loanApi.getUtils({ static: 'true' }).then((r) => r.companies || []));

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
        loanApi.getUtils,
        {
            company: { value: company, queryParamKey: 'company_id' },
            employee: dropdownFields.employee,
            status: dropdownFields.status,
            loan_type: dropdownFields.loan_type,
            pay_period: dropdownFields.pay_period,
            start_date: dropdownFields.start_date,
            end_date: dropdownFields.end_date,
        },
        { defaultPageSize: 10 }
    );

    // 4.5. Statistics State & Fetching
    const [showOverview, setShowOverview] = useState(false);
    const [showStats, setShowStats] = useState(false);
    const [statsLoading, setStatsLoading] = useState(false);
    const [statistics, setStatistics] = useState(null);

    const fetchStatistics = useCallback(async () => {
        if (!company) return;
        setStatsLoading(true);
        try {
            const data = await loanApi.getCompanyStatistics({
                companyId: company,
                start_date: activeFilters.start_date || undefined,
                end_date: activeFilters.end_date || undefined,
                pay_period_id: activeFilters.pay_period_id || undefined,
            });
            setStatistics(data);
        } catch (err) {
            console.error('Failed to fetch loan statistics:', err);
        } finally {
            setStatsLoading(false);
        }
    }, [company, activeFilters.start_date, activeFilters.end_date, activeFilters.pay_period_id]);

    const hasPayPeriod = Boolean(activeFilters.pay_period_id);

    // Fetch statistics when unhidden or company/filters change
    useEffect(() => {
        if (showStats && hasPayPeriod) {
            fetchStatistics();
        }
    }, [showStats, hasPayPeriod, fetchStatistics]);

    // 5. Global Record History Actions & Page-Level Delete
    const recordActions = useRecordActions({
        modelName: 'Loan',
        basePath: '/loan/loan-management',
        selectedCompany: company,
        deleteApiFn: loanApi.delete,
        historyApiFn: loanApi.getHistory,
        modelHistoryApiFn: loanApi.getHistory,
        recordLabel: (row) => row?.employee_details?.employee_full_name ? `${row.employee_details.employee_full_name} (${row.employee_details.employee_id})` : `#${row.id}`,
        onDeleteSuccess: () => {
            fetchLoans();
            if (showStats) {
                fetchStatistics();
            }
        }
    });

    // 6. Paginated List Fetching
    const {
        dataList: loans,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList: fetchLoans,
    } = useFetchList(loanApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: {
            status: activeFilters.status || undefined,
            employeeId: activeFilters.employee_id || undefined,
            loan_type_id: activeFilters.loan_type_id || undefined,
            pay_period_id: activeFilters.pay_period_id || undefined,
            start_date: activeFilters.start_date || undefined,
            end_date: activeFilters.end_date || undefined,
            search: activeFilters.search || undefined,
        },
        passAsObject: true,
        autoFetch: !initLoading,
        errorMessage: 'Failed to fetch loan records.',
    });

    const [submitting, setSubmitting] = useState(false);
    const [formErrors, setFormErrors] = useState({});

    // Modal controllers
    const createModal = useModal();

    // 8. CRUD Form and Action Handlers
    const handleCreate = async (formData) => {
        setSubmitting(true);
        setFormErrors({});
        try {
            // Reformat variables for backend api schema if needed.
            // Payload needs: employee, loan_type, loan_amount, loan_date, total_installments, interest_rate, remarks.
            const payload = {
                employee: formData.employee,
                loan_type: Number(formData.loan_type),
                loan_amount: String(formData.loan_amount),
                loan_date: formData.loan_date,
                total_installments: Number(formData.total_installments),
                interest_rate: Number(formData.interest_rate),
                reason: formData.reason.trim(),
                remarks: formData.remarks,
                repayment_start_date: formData.repayment_start_date || null
            };
            const res = await loanApi.create(payload);
            showToast('Loan request created successfully.', 'success');
            createModal.hide();
            if (res && res.id) {
                router.push(`/loan/loan-management/${res.id}?company_id=${company}`);
            } else {
                fetchLoans();
                if (showStats) {
                    fetchStatistics();
                }
            }
        } catch (err) {
            showToast(err.message || 'Failed to create loan request.', 'danger');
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

    const handleViewRepaymentLoan = useCallback((record) => {
        const id = record?.loan_id || record?.id;
        if (id) {
            router.push(`/loan/loan-management/${id}?company_id=${company}`);
        }
    }, [router, company]);

    // 9. Table configuration hook mapping
    const { columns, actions } = useLoanTableConfig({
        onView: recordActions.handleView,
        onDelete: recordActions.deleteConfirmModal.show,
        onHistory: recordActions.recordHistoryModal.show,
    });

    // ── Bulk disburse ─────────────────────────────────────────────────────
    // APPROVED and DISBURSED both qualify: a partially disbursed loan is still owed money,
    // and the single-record page had to learn the same thing. The status is compared
    // case-insensitively because it arrives from two serializers that disagree on casing.
    const isDisbursable = useCallback((row) => {
        const status = String(row?.status || '').toUpperCase();
        return status === 'APPROVED' || status === 'DISBURSED' || status === 'ACTIVE';
    }, []);
    const selection = useRowSelection(loans, isDisbursable);
    const bulkDisburseModal = useModal();

    const selectionColumns = useMemo(
        () => selection.filterColumns([
            makeSelectionColumn(selection, {
                ineligibleTitle: 'Only an approved loan with money still to pay out can be disbursed.',
            }),
            ...columns,
        ]),
        [columns, selection],
    );

    // What the bulk modal pays: the loan amount less whatever has already gone out. The list
    // row does not carry a disbursed total, so `total_paid` — principal recovered — is the
    // wrong figure to subtract and is deliberately not used here; the backend computes the
    // real outstanding itself when no amount is sent.
    const bulkRows = useMemo(
        () => selection.validRows.map((row) => ({
            id: row.id,
            employeeName: row.employee_details?.employee_full_name || '—',
            employeeId: row.employee_details?.employee_id || '',
            outstanding: row.loan_amount,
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
                title="Loan Management"
            >
                <PageTitle title="Loan Management" />

                {/* Filters & Table Container */}
                <Row>
                    <Col xl={12}>
                        <LoanFilters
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
                            onExportClick={() => router.push(`/loan/loan-reports${company ? `?company=${company}` : ''}`)}
                            preActions={
                                <>
                                    <AnalyticsButton
                                        show={showOverview}
                                        onClick={() => setShowOverview((prev) => !prev)}
                                        label="Loan Overview"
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
                                        moduleConfig={BORROWING_MODULES.LOAN}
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
                                    onView={handleViewRepaymentLoan}
                                    onClose={() => setShowStats(false)}
                                />
                            </div>
                        </SmoothCollapse>

                        <SmartTableSection
                            data={loans}
                            columns={selectionColumns}
                            actions={actions}
                            can={can}
                            pagination={pagination}
                            tableLoading={tableLoading}
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            searchPlaceholder="Search by employee name, loan type name, loan type code, employee id"
                            pageSize={pageSize}
                            onPageSizeChange={handlePageSizeChange}
                            onPageChange={handlePageChange}
                            company={company}
                            onRowClick={recordActions.handleView}
                            title="Loan Requests"
                            titleIcon="solar:hand-stars-broken"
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
                                            {selection.validIds.length} loan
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
                    defaultMethod="CASH"
                    chooseChequePage
                    show={bulkDisburseModal.open}
                    onHide={bulkDisburseModal.hide}
                    rows={bulkRows}
                    onDisburseBatch={loanApi.disburseBatch}
                    sources={loanPaymentSources}
                    companyId={company}
                    noun="loan"
                    title="Disburse Selected Loans"
                    onFinished={() => {
                        selection.clear();
                        fetchLoans();
                    }}
                />

                <CreateLoanModal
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

export default LoanManagementPage;
