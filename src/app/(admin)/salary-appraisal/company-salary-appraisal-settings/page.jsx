'use client';

import React, { useMemo, useState } from 'react';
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
import { companySalaryAppraisalSettingsApi } from './utils/companySalaryAppraisalSettingsApi';
import CompanySalaryAppraisalSettingsFilters from './components/CompanySalaryAppraisalSettingsFilters';
import { useCompanySalaryAppraisalSettingsTableConfig } from './hooks/useCompanySalaryAppraisalSettingsTableConfig';
import CreateCompanySalaryAppraisalSettingModal from './modals/CreateCompanySalaryAppraisalSettingModal';

const FEATURE_NAME = 'company-salary-appraisal-settings';

export default function CompanySalaryAppraisalSettingsPage() {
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
        const res = await companySalaryAppraisalSettingsApi.getUtils({ static: 'true' });
        return res?.companies || [];
    });

    // 3. Dropdowns & URL Synchronization
    const dropdownConfig = useMemo(
        () => ({
            company: {
                value: company,
                queryParamKey: 'company_id',
            },
        }),
        [company]
    );

    const {
        appliedFilters,
        handleClearFilters,
        searchText,
        setSearchText,
        pageNo,
        pageSize,
        activeFilters,
        activeFilterCount,
        patchUrl,
    } = useDependencyDropdowns(companySalaryAppraisalSettingsApi.getUtils, dropdownConfig, {
        defaultPageSize: 20,
    });

    // 4. Paginated List Fetching
    const {
        dataList: settingsList,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList,
    } = useFetchList(companySalaryAppraisalSettingsApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: !companyLoading,
        errorMessage: 'Failed to fetch company salary appraisal settings.',
    });

    // 5. Modal Controllers & Handlers
    const createModal = useModal();
    const [submitting, setSubmitting] = useState(false);

    // 6. Record Actions (Row History, Model History, Navigation)
    const recordActions = useRecordActions({
        modelName: 'Salary Appraisal Setting',
        basePath: '/salary-appraisal/company-salary-appraisal-settings',
        selectedCompany: company,
        urlCompanyKey: 'company_id',
        deleteApiFn: companySalaryAppraisalSettingsApi.delete,
        historyApiFn: companySalaryAppraisalSettingsApi.getHistory,
        modelHistoryApiFn: companySalaryAppraisalSettingsApi.getModelHistory,
        recordLabel: (row) => row?.company_name || `Setting #${row?.id}`,
        onDeleteSuccess: () => {
            fetchList(company, pageNo, pageSize, activeFilters);
        },
    });

    const handleView = (row) => {
        if (!row?.id) return;
        router.push(`/salary-appraisal/company-salary-appraisal-settings/${row.id}`);
    };

    const handleCreate = async (payload) => {
        setSubmitting(true);
        try {
            await companySalaryAppraisalSettingsApi.create(payload);
            showToast('Salary appraisal setting created successfully.', 'success');
            createModal.hide();
            fetchList(company, pageNo, pageSize, activeFilters);
        } catch (err) {
            showToast(err.message || 'Failed to create salary appraisal setting.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // 7. Table Configuration (Only View Details & Audit History on list page per Enterprise standard)
    const { columns, actions } = useCompanySalaryAppraisalSettingsTableConfig({
        can,
        onView: handleView,
        onHistory: recordActions.recordHistoryModal.show,
    });

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || companyLoading}
                subName="Promotion and Appraisal"
                title="Salary Appraisal Settings"
            >
                <PageTitle title="Salary Appraisal Settings" />

                <Row>
                    <Col xl={12}>
                        {/* Filters & Actions Header */}
                        <CompanySalaryAppraisalSettingsFilters
                            companyOptions={companies}
                            company={company}
                            onCompanyChange={handleCompanyChange}
                            onResetFilters={handleClearFilters}
                            activeFilterCount={activeFilterCount}
                            appliedFilters={appliedFilters}
                            canCreate={can.create}
                            canAuditViewModel={can.auditViewModel}
                            onCreateClick={createModal.show}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                        />

                        {/* Smart Table Section without Search */}
                        <SmartTableSection
                            title="Salary Appraisal Settings"
                            titleIcon="solar:settings-minimalistic-broken"
                            data={settingsList}
                            columns={columns}
                            actions={actions}
                            can={can}
                            isNavigation={true}
                            pagination={pagination}
                            tableLoading={tableLoading}
                            pageSize={pageSize}
                            onPageSizeChange={(size) =>
                                patchUrl({
                                    page_size: String(size),
                                    page: '1',
                                })
                            }
                            onPageChange={(p) => patchUrl({ page: String(p) })}
                            company={company}
                            onRowClick={handleView}
                            rowClassName="entity-list-row cursor-pointer"
                            emptyText="No salary appraisal settings found."
                        />
                    </Col>
                </Row>

                {/* Create Setting Modal */}
                <CreateCompanySalaryAppraisalSettingModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreate}
                    companies={companies}
                    preselectedCompany={company}
                    submitting={submitting}
                />

                {/* Action Modals (Record History, Model History) */}
                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
}
