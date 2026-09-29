'use client';

import React, { useMemo, useState } from 'react';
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
import { terminationPolicyApi } from './utils/terminationPolicyApi';
import TerminationPolicyFilters from './components/TerminationPolicyFilters';
import { useTerminationPolicyTableConfig } from './hooks/useTerminationPolicyTableConfig';
import CreateTerminationPolicyModal from './modals/CreateTerminationPolicyModal';

const FEATURE_NAME = 'company-termination-policy-settings';

export default function TerminationPolicyPage() {
    const router = useRouter();

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model',
    ]);

    // 2. Global Company Filter Context
    const {
        companies,
        companyId: company,
        loading: companyLoading,
        handleCompanyChange,
    } = useCompanyFilter(
        async () => {
            const res = await terminationPolicyApi.getUtils({ static: 'true' });
            return res?.companies || [];
        },
        { urlKey: 'company_id' }
    );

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
    } = useDependencyDropdowns(terminationPolicyApi.getUtils, dropdownConfig, {
        defaultPageSize: 20,
    });

    // 4. Paginated List Fetching
    const {
        dataList: policies,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList,
    } = useFetchList(terminationPolicyApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: Boolean(company) && !companyLoading,
        errorMessage: 'Failed to fetch termination policies.',
    });

    // 5. Modal Controllers
    const createModal = useModal();
    const [submitting, setSubmitting] = useState(false);

    // 6. Record Actions (Row History, Model History)
    const recordActions = useRecordActions({
        modelName: 'Termination Policy',
        basePath: '/offboarding/termination-policy',
        selectedCompany: company,
        urlCompanyKey: 'company_id',
        historyApiFn: terminationPolicyApi.getHistory,
        modelHistoryApiFn: terminationPolicyApi.getModelHistory,
        recordLabel: (row) => row?.notice_period_name || `#${row?.id}`,
    });

    // Handlers
    const handleView = (row) => {
        if (!row?.id) return;
        const companyQuery = company ? `?company_id=${company}` : '';
        router.push(`/offboarding/termination-policy/${row.id}${companyQuery}`);
    };

    const handleHistory = (row) => {
        recordActions.recordHistoryModal.show(row);
    };

    const handleCreate = async (payload) => {
        setSubmitting(true);
        try {
            const res = await terminationPolicyApi.create(payload);
            showToast('Termination policy created successfully.', 'success');
            createModal.hide();
            const newId = res?.id || res?.data?.id;
            if (newId) {
                const companyQuery = company ? `?company_id=${company}` : '';
                router.push(`/offboarding/termination-policy/${newId}${companyQuery}`);
            } else {
                fetchList(company, pageNo, pageSize, activeFilters);
            }
        } catch (err) {
            showToast(err.message || 'Failed to create termination policy.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // 7. Table Configuration (Only View Details & Record History - Edit and Delete are excluded from list page)
    const { columns, actions } = useTerminationPolicyTableConfig({
        can,
        onView: handleView,
        onHistory: handleHistory,
    });

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || companyLoading}
                selectedCompany={company}
                subName="Offboarding"
                title="Termination Policy"
            >
                <PageTitle title="Termination Policy" />

                <Row>
                    <Col xl={12}>
                        {/* Filters & Actions Header */}
                        <TerminationPolicyFilters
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

                        {/* Smart Table */}
                        <SmartTableSection
                            title="Termination Policies"
                            titleIcon="solar:shield-check-broken"
                            data={policies}
                            columns={columns}
                            actions={actions}
                            can={can}
                            searchPlaceholder="search by period name"
                            pagination={pagination}
                            tableLoading={tableLoading}
                            searchText={searchText}
                            onSearchChange={setSearchText}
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
                            emptyText="No termination policies found for the selected company."
                        />
                    </Col>
                </Row>

                {/* Create Policy Modal */}
                <CreateTerminationPolicyModal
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
