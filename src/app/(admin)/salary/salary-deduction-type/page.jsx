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
import { salaryDeductionApi } from './utils/salaryDeductionApi';
import SalaryDeductionFilters from './components/SalaryDeductionFilters';
import { useSalaryDeductionTableConfig } from './hooks/useSalaryDeductionTableConfig';
import CreateSalaryDeductionModal from './modals/CreateSalaryDeductionModal';

const FEATURE_NAME = 'salary-deduction-type';

const CATEGORY_OPTIONS = [
    { value: 'STATUTORY', label: 'Statutory Deduction' },
    { value: 'TAX', label: 'Tax' },
    { value: 'INSURANCE', label: 'Insurance' },
    { value: 'LOAN', label: 'Loan Repayment' },
    { value: 'ADVANCE', label: 'Salary Advance' },
    { value: 'VOLUNTARY', label: 'Voluntary Deduction' },
    { value: 'OTHER', label: 'Other' },
];

const CALCULATION_TYPE_OPTIONS = [
    { value: 'FIXED', label: 'Fixed Amount' },
    { value: 'PERCENTAGE', label: 'Percentage of Gross Salary' },
];

export default function SalaryDeductionTypesPage() {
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

    // 2. Global Company Filter Context
    const {
        companies,
        companyId: company,
        loading: companyLoading,
        handleCompanyChange,
    } = useCompanyFilter(async () => {
        const res = await salaryDeductionApi.getUtils({ static: 'true' });
        return res?.companies || [];
    });

    // 3. Dropdown Config for Dependencies, Status, and URL Sync
    const dropdownConfig = useMemo(
        () => ({
            company: {
                value: company,
                queryParamKey: 'company_id',
            },
            category: {
                apiKey: 'static',
                queryParamKey: 'category',
                label: 'Category',
                options: CATEGORY_OPTIONS,
                isStatic: true,
            },
            calculation_type: {
                apiKey: 'static',
                queryParamKey: 'calculation_type',
                label: 'Calculation Type',
                options: CALCULATION_TYPE_OPTIONS,
                isStatic: true,
            },
            is_mandatory: {
                apiKey: 'static',
                queryParamKey: 'is_mandatory',
                label: 'Mandatory Status',
                options: [
                    { value: 'true', label: 'Mandatory' },
                    { value: 'false', label: 'Optional' },
                ],
                isStatic: true,
            },
            is_active: {
                apiKey: 'static',
                queryParamKey: 'is_active',
                label: 'Status',
                options: [
                    { value: 'true', label: 'Active' },
                    { value: 'false', label: 'Inactive' },
                ],
                isStatic: true,
            },
        }),
        [company]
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
    } = useDependencyDropdowns(salaryDeductionApi.getUtils, dropdownConfig, {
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
        dataList: deductions,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList,
    } = useFetchList(salaryDeductionApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: Boolean(company) && !companyLoading,
        errorMessage: 'Failed to fetch salary deduction types.',
    });

    // 6. Record Actions (View Details, Model History, Record History)
    const createModal = useModal();
    const [submitting, setSubmitting] = useState(false);

    const recordActions = useRecordActions({
        modelName: 'Salary Deduction Type',
        basePath: '/salary/salary-deduction-type',
        selectedCompany: company,
        deleteApiFn: salaryDeductionApi.delete,
        historyApiFn: salaryDeductionApi.getHistory,
        modelHistoryApiFn: salaryDeductionApi.getModelHistory,
        recordLabel: (row) => row?.deduction_name || `Deduction #${row?.id}`,
        onDeleteSuccess: () => fetchList(company, pageNo, pageSize, activeFilters),
    });

    // 7. Table Configuration (View Details, Record History - Edit and Delete handled in Details Page)
    const { columns, actions } = useSalaryDeductionTableConfig({
        can,
        onView: recordActions.handleView,
        onHistory: recordActions.recordHistoryModal.show,
    });

    // 8. Create Handler (Redirects to Details Page upon creation)
    const handleCreate = async (formData) => {
        setSubmitting(true);
        try {
            const res = await salaryDeductionApi.create(formData);
            showToast('Salary deduction created successfully.', 'success');
            createModal.hide();
            const newId = res?.id || res?.data?.id || res?.pk;
            if (newId) {
                router.push(`/salary/salary-deduction-type/${newId}`);
            } else {
                fetchList(company, pageNo, pageSize, activeFilters);
            }
        } catch (err) {
            showToast(err.message || 'Failed to create salary deduction.', 'danger');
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
                subName="Salary"
                title="Salary Deduction Types"
            >
                <PageTitle title="Salary Deduction Types" />

                <Row>
                    <Col xl={12}>
                        {/* High-density Filter Bar */}
                        <SalaryDeductionFilters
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

                        {/* Paginated Data Grid with Row Click Navigation */}
                        <SmartTableSection
                            data={deductions}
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

                {/* Create Modal Dialog */}
                <CreateSalaryDeductionModal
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