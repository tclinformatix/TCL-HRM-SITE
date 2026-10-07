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
import { salaryAllowanceApi } from './utils/salaryAllowanceApi';
import SalaryAllowanceFilters from './components/SalaryAllowanceFilters';
import { useSalaryAllowanceTableConfig } from './hooks/useSalaryAllowanceTableConfig';
import CreateSalaryAllowanceModal from './modals/CreateSalaryAllowanceModal';

const FEATURE_NAME = 'salary-allowance-type';

export default function SalaryAllowancesPage() {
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

    const [calculationTypeOptions, setCalculationTypeOptions] = useState([
        { value: 'FIXED', label: 'Fixed Amount' },
        { value: 'PERCENTAGE', label: 'Percentage of Base Salary' },
    ]);

    // 2. Global Company Filter Context
    const {
        companies,
        companyId: company,
        loading: companyLoading,
        handleCompanyChange,
    } = useCompanyFilter(async () => {
        const res = await salaryAllowanceApi.getUtils({ static: 'true' });
        if (res?.calculation_types) {
            if (Array.isArray(res.calculation_types)) {
                setCalculationTypeOptions(res.calculation_types);
            } else if (typeof res.calculation_types === 'object') {
                setCalculationTypeOptions(
                    Object.entries(res.calculation_types).map(([k, v]) => ({
                        value: k,
                        label: v,
                    }))
                );
            }
        }
        return res?.companies || [];
    });

    // 3. Dropdown Config for Dependencies, Status, and URL Sync
    const dropdownConfig = useMemo(
        () => ({
            company: {
                value: company,
                queryParamKey: 'company_id',
            },
            calculation_type: {
                queryParamKey: 'calculation_type',
                label: 'Calculation Type',
                options: calculationTypeOptions,
                isStatic: true,
            },
            is_taxable: {
                queryParamKey: 'is_taxable',
                label: 'Taxable Status',
                options: [
                    { value: 'true', label: 'Taxable' },
                    { value: 'false', label: 'Non-Taxable' },
                ],
                isStatic: true,
            },
            is_mandatory: {
                queryParamKey: 'is_mandatory',
                label: 'Mandatory Status',
                options: [
                    { value: 'true', label: 'Mandatory' },
                    { value: 'false', label: 'Optional' },
                ],
                isStatic: true,
            },
            is_active: {
                queryParamKey: 'is_active',
                label: 'Status',
                options: [
                    { value: 'true', label: 'Active' },
                    { value: 'false', label: 'Inactive' },
                ],
                isStatic: true,
            },
        }),
        [company, calculationTypeOptions]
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
    } = useDependencyDropdowns(salaryAllowanceApi.getUtils, dropdownConfig, {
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
        dataList: allowances,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList,
    } = useFetchList(salaryAllowanceApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: Boolean(company) && !companyLoading,
        errorMessage: 'Failed to fetch salary allowance types.',
    });

    // 6. Record Actions (View Details, Model History, Record History)
    const createModal = useModal();
    const [submitting, setSubmitting] = useState(false);

    const recordActions = useRecordActions({
        modelName: 'Salary Allowance Type',
        basePath: '/salary/salary-allowance-type',
        selectedCompany: company,
        deleteApiFn: salaryAllowanceApi.delete,
        historyApiFn: salaryAllowanceApi.getHistory,
        modelHistoryApiFn: salaryAllowanceApi.getModelHistory,
        recordLabel: (row) => row?.allowance_name || `Allowance #${row?.id}`,
        onDeleteSuccess: () => fetchList(company, pageNo, pageSize, activeFilters),
    });

    // 7. Table Configuration (View Details, Record History - Edit and Delete handled in Details Page)
    const { columns, actions } = useSalaryAllowanceTableConfig({
        can,
        onView: recordActions.handleView,
        onHistory: recordActions.recordHistoryModal.show,
    });

    // 8. Create Handler
    const handleCreate = async (formData) => {
        setSubmitting(true);
        try {
            const res = await salaryAllowanceApi.create(formData);
            showToast('Salary allowance created successfully.', 'success');
            createModal.hide();
            const newId = res?.id || res?.data?.id || res?.pk;
            if (newId) {
                router.push(`/salary/salary-allowance-type/${newId}`);
            } else {
                fetchList(company, pageNo, pageSize, activeFilters);
            }
        } catch (err) {
            showToast(err.message || 'Failed to create salary allowance.', 'danger');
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
                title="Salary Allowance Types"
            >
                <PageTitle title="Salary Allowance Types" />

                <Row>
                    <Col xl={12}>
                        {/* High-density Filter Bar */}
                        <SalaryAllowanceFilters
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
                            data={allowances}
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
                <CreateSalaryAllowanceModal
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