'use client';

import React, { useMemo, useState, useCallback, useEffect } from 'react';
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

// Module-Specific API, Components, Modals, and Table Config
import { bonusTypesApi } from './utils/bonusTypesApi';
import BonusTypesFilters from './components/BonusTypesFilters';
import { useBonusTypesTableConfig } from './hooks/useBonusTypesTableConfig';
import CreateBonusTypeModal from './modals/CreateBonusTypeModal';

const FEATURE_NAME = 'bonus-types';

const DEFAULT_CALC_OPTIONS = [
    { value: 'FIXED', label: 'Fixed Amount' },
    { value: 'PERCENTAGE', label: 'Percentage of Salary' },
    { value: 'PERFORMANCE', label: 'Performance Based' },
];

export default function BonusTypesPage() {
    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view',
        'create',
        'update',
        'delete',
        'audit-view',
        'audit-view-model',
    ]);

    const router = useRouter();
    const [calculationTypeOptions, setCalculationTypeOptions] = useState(DEFAULT_CALC_OPTIONS);

    // 2. Global Company Filter Context
    const {
        companies,
        companyId: company,
        loading: companyLoading,
        handleCompanyChange,
    } = useCompanyFilter(async () => {
        const res = await bonusTypesApi.getUtils({ static: 'true' });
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

    // 3. Dropdowns & URL Synchronization
    const dropdownConfig = useMemo(
        () => ({
            company: {
                value: company,
                queryParamKey: 'company_id',
            },
            calculation_type: {
                queryParamKey: 'calculation_type',
                label: 'Calculation Type',
            },
            is_taxable: {
                queryParamKey: 'is_taxable',
                label: 'Tax Treatment',
            },
            is_recurring: {
                queryParamKey: 'is_recurring',
                label: 'Recurrence',
            },
            is_active: {
                queryParamKey: 'is_active',
                label: 'Status',
            },
        }),
        [company]
    );

    const {
        appliedFilters,
        fields,
        handleFilterChange,
        handleClearFilters,
        handleRemoveFilter,
        searchText,
        setSearchText,
        pageNo,
        pageSize,
        activeFilters,
        activeFilterCount,
        patchUrl,
    } = useDependencyDropdowns(bonusTypesApi.getUtils, dropdownConfig, {
        defaultPageSize: 20,
    });

    // 4. Paginated List Fetching
    const {
        dataList: bonusTypes,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList,
    } = useFetchList(bonusTypesApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: Boolean(company) && !companyLoading,
        errorMessage: 'Failed to fetch bonus types.',
    });

    // 5. Modal Controllers
    const createModal = useModal();
    const [submitting, setSubmitting] = useState(false);

    // 6. Record Actions Orchestrator (View Details Navigation, Row History, Model History)
    // Note: Edit and Delete are handled exclusively on the Details Page per Enterprise Standards
    const recordActions = useRecordActions({
        modelName: 'Bonus Type',
        basePath: '/salary/bonus-types',
        selectedCompany: company,
        urlCompanyKey: 'company_id',
        deleteApiFn: bonusTypesApi.delete,
        historyApiFn: bonusTypesApi.getHistory,
        modelHistoryApiFn: bonusTypesApi.getModelHistory,
        recordLabel: (row) => row?.bonus_name || `#${row?.id}`,
        onDeleteSuccess: () => fetchList(company, pageNo, pageSize, activeFilters),
    });

    // 7. Table Columns and Row Actions
    const { columns, actions } = useBonusTypesTableConfig({
        can,
        onView: recordActions.handleView,
        onHistory: recordActions.recordHistoryModal.show,
    });

    // Handlers
    const handleCreate = async (payload) => {
        setSubmitting(true);
        try {
            const created = await bonusTypesApi.create(payload);
            showToast('Bonus type created successfully.', 'success');
            createModal.hide();
            const newId = created?.id || created?.pk;
            if (newId) {
                router.push(`/salary/bonus-types/${newId}`);
            } else {
                fetchList(company, pageNo, pageSize, activeFilters);
            }
        } catch (err) {
            showToast(err.message || 'Failed to create bonus type.', 'danger');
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
                subName="Salary Administration"
                title="Bonus Types"
            >
                <PageTitle title="Bonus Types" />

                <Row>
                    <Col xl={12}>
                        {/* High-density Filter Bar */}
                        <BonusTypesFilters
                            companyOptions={companies}
                            company={company}
                            onCompanyChange={handleCompanyChange}
                            fields={fields}
                            calculationTypeOptions={calculationTypeOptions}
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

                        {/* Standardized Smart Table */}
                        <SmartTableSection
                            data={bonusTypes}
                            columns={columns}
                            actions={actions}
                            can={can}
                            searchPlaceholder="search by name or code"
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

                {/* Create Modal */}
                <CreateBonusTypeModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreate}
                    companies={companies}
                    preselectedCompany={company}
                    calculationTypes={calculationTypeOptions}
                    submitting={submitting}
                />

                {/* Global Model and Row History Modals */}
                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
}