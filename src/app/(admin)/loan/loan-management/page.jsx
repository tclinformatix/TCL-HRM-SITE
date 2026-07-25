'use client';

import React, { useState, useMemo } from 'react';
import { Col, Row } from 'react-bootstrap';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import { useRouter } from 'next/navigation';
import PageTitle from '@/components/ui/PageTitle';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';
import SmartTableSection from '@/components/table/SmartTableSection';
import { showToast } from '@/utils/toast';

// Global Hooks
import { useModal } from '@/hooks/useModalView';
import useFetchList from '@/hooks/useFetchList';
import useCompanyFilter from '@/hooks/useCompanyFilter';
import useModulePermissions from '@/hooks/useModulePermissions';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions';

// Module Components
import LoanFilters from './components/LoanFilters';
import { loanApi } from './utils/loanApi';
import { useLoanTableConfig } from './hooks/useLoanTableConfig';

// Extracted Modals
import CreateLoanModal from './modals/CreateLoanModal';

const LoanManagementPage = () => {
    const FEATURE_NAME = 'loan-management';
    const router = useRouter();

    // 1. RBAC Permissions
    const customActions = useMemo(() => ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'approve', 'reject', 'export'], []);
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, customActions);

    const uiPermissions = useMemo(() => ({
        ...can,
        canView: !!can.view,
        canCreate: !!can.create,
        canUpdate: !!can.update,
        canDelete: !!can.delete,
        canAuditView: !!can.auditView,
        canAuditViewModel: !!can.auditViewModel,
    }), [can]);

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
        loanApi.getUtils,
        {
            company: { value: company, queryParamKey: 'company_id' },
            employee: dropdownFields.employee,
            status: dropdownFields.status,
            loan_type: dropdownFields.loan_type,
            start_date: dropdownFields.start_date,
            end_date: dropdownFields.end_date,
        },
        { defaultPageSize: 10 }
    );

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
            start_date: activeFilters.start_date || undefined,
            end_date: activeFilters.end_date || undefined,
            search: activeFilters.search || undefined,
        },
        passAsObject: true,
        autoFetch: !initLoading,
        errorMessage: 'Failed to fetch loan records.',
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
            // Reformat variables for backend api schema if needed.
            // Payload needs: employee, loan_type, loan_amount, loan_date, total_installments, interest_rate, remarks.
            const payload = {
                employee: formData.employee,
                loan_type: Number(formData.loan_type),
                loan_amount: String(formData.loan_amount),
                loan_date: formData.loan_date,
                total_installments: Number(formData.total_installments),
                interest_rate: Number(formData.interest_rate),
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

    // 9. Table configuration hook mapping
    const { columns, actions } = useLoanTableConfig({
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
                            canCreate={uiPermissions.canCreate}
                            canAuditViewModel={uiPermissions.canAuditViewModel}
                            onCreateClick={createModal.show}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                        />

                        <SmartTableSection
                            data={loans}
                            columns={columns}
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
                        />
                    </Col>
                </Row>

                {/* Modals orchestration */}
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
