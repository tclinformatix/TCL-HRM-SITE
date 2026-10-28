'use client';

import { useCallback, useMemo, useState } from 'react';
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

// Module-Specific API, Components, Modals, and Table Config
import { loanTypeApi } from './utils/loanTypeApi';
import {
    REPAYMENT_TYPE_OPTIONS,
    CALCULATION_TYPE_OPTIONS,
    INTEREST_METHOD_OPTIONS,
    MULTIPLE_OPTIONS,
    STATUS_OPTIONS,
    choicesToOptions,
} from './utils/loanTypeConstants';
import LoanTypeFilters from './components/LoanTypeFilters';
import { useLoanTypeTableConfig } from './hooks/useLoanTypeTableConfig';
import CreateLoanTypeModal from './modals/CreateLoanTypeModal';

const FEATURE_NAME = 'loan-types';

export default function LoanTypesPage() {
    const router = useRouter();

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view',
        'create',
        'update',
        'delete',
        'audit-view',
        'audit-view-model',
    ]);

    const [choiceOptions, setChoiceOptions] = useState({
        repayment_type: REPAYMENT_TYPE_OPTIONS,
        max_loan_calculation_type: CALCULATION_TYPE_OPTIONS,
        interest_method: INTEREST_METHOD_OPTIONS,
    });

    // 2. Global Company Filter Context
    const {
        companies,
        companyId: company,
        loading: companyLoading,
        handleCompanyChange,
    } = useCompanyFilter(async () => {
        const res = await loanTypeApi.getUtils({ static: 'true' });
        setChoiceOptions({
            repayment_type: choicesToOptions(res?.repayment_types, REPAYMENT_TYPE_OPTIONS),
            max_loan_calculation_type: choicesToOptions(res?.max_loan_calculation_types, CALCULATION_TYPE_OPTIONS),
            interest_method: choicesToOptions(res?.interest_methods, INTEREST_METHOD_OPTIONS),
        });
        return res?.companies || [];
    });

    // 3. Dropdown Config for Dependencies, Status, and URL Sync
    const dropdownConfig = useMemo(
        () => ({
            company: {
                value: company,
                queryParamKey: 'company_id',
            },
            repayment_type: {
                queryParamKey: 'repayment_type',
                label: 'Repayment Type',
                options: choiceOptions.repayment_type,
                isStatic: true,
            },
            max_loan_calculation_type: {
                queryParamKey: 'max_loan_calculation_type',
                label: 'Limit Type',
                options: choiceOptions.max_loan_calculation_type,
                isStatic: true,
            },
            interest_method: {
                queryParamKey: 'interest_method',
                label: 'Interest Method',
                options: choiceOptions.interest_method,
                isStatic: true,
            },
            allow_multiple: {
                queryParamKey: 'allow_multiple',
                label: 'Multiple Loans',
                options: MULTIPLE_OPTIONS,
                isStatic: true,
            },
            is_active: {
                queryParamKey: 'is_active',
                label: 'Status',
                options: STATUS_OPTIONS,
                isStatic: true,
            },
        }),
        [company, choiceOptions]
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
        handlePageChange,
        handlePageSizeChange,
    } = useDependencyDropdowns(loanTypeApi.getUtils, dropdownConfig, {
        defaultPageSize: 20,
    });

    // 4. Filter Removal Callback
    const handleRemoveFilter = useCallback(
        (filterKey) => {
            handleFilterChange(filterKey, '');
        },
        [handleFilterChange]
    );

    // 5. Paginated List Fetching
    const {
        dataList: loanTypes,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList,
    } = useFetchList(loanTypeApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: Boolean(company) && !companyLoading,
        errorMessage: 'Failed to fetch loan types.',
    });

    // 6. Record Actions (View Details, Model History, Record History)
    const createModal = useModal();
    const [submitting, setSubmitting] = useState(false);

    const recordActions = useRecordActions({
        modelName: 'Loan Type',
        basePath: '/loan/loan-types',
        selectedCompany: company,
        deleteApiFn: loanTypeApi.delete,
        historyApiFn: loanTypeApi.getHistory,
        modelHistoryApiFn: loanTypeApi.getModelHistory,
        recordLabel: (row) => row?.loan_name || `Loan Type #${row?.id}`,
        onDeleteSuccess: () => fetchList(company, pageNo, pageSize, activeFilters),
    });

    // 7. Table Configuration (Edit and Delete handled in Details Page)
    const { columns, actions } = useLoanTypeTableConfig({
        can,
        onView: recordActions.handleView,
        onHistory: recordActions.recordHistoryModal.show,
    });

    // 8. Create Handler
    const handleCreate = async (formData) => {
        setSubmitting(true);
        try {
            const res = await loanTypeApi.create(formData);
            showToast('Loan type created successfully.', 'success');
            createModal.hide();
            if (res?.id) {
                router.push(`/loan/loan-types/${res.id}`);
            } else {
                fetchList(company, pageNo, pageSize, activeFilters);
            }
        } catch (err) {
            showToast(err.message || 'Failed to create loan type.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || companyLoading}
                subName="Loan"
                title="Loan Types"
            >
                <PageTitle title="Loan Types" />

                <Row>
                    <Col xl={12}>
                        <LoanTypeFilters
                            companyOptions={companies}
                            company={company}
                            onCompanyChange={handleCompanyChange}
                            fields={fields}
                            onFilterChange={handleFilterChange}
                            onResetFilters={handleClearFilters}
                            onRemoveFilter={handleRemoveFilter}
                            activeFilterCount={activeFilterCount}
                            appliedFilters={appliedFilters}
                            canCreate={can.create}
                            canAuditViewModel={can.auditViewModel}
                            onCreateClick={createModal.show}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                        />

                        <SmartTableSection
                            data={loanTypes}
                            columns={columns}
                            actions={actions}
                            can={can}
                            pagination={pagination}
                            tableLoading={tableLoading}
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            searchPlaceholder="Search by name or code..."
                            pageSize={pageSize}
                            onPageSizeChange={handlePageSizeChange}
                            onPageChange={handlePageChange}
                            company={company}
                            onRowClick={recordActions.handleView}
                        />
                    </Col>
                </Row>

                <CreateLoanTypeModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreate}
                    companies={companies}
                    preselectedCompany={company}
                    submitting={submitting}
                />

                {/* Global Delete Confirm & History Modals */}
                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
}
