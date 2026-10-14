'use client';

import React, { useMemo, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useRouter } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';
import PageTitle from '@/components/ui/PageTitle';
import SmartTableSection from '@/components/table/SmartTableSection';
import { showToast } from '@/utils/toast';

// Global Hooks
import { useModal } from '@/hooks/useModalView';
import useFetchList from '@/hooks/useFetchList';
import useCompanyFilter from '@/hooks/useCompanyFilter';
import useModulePermissions from '@/hooks/useModulePermissions';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';

// Feature Components & Modals
import LeavePolicyFilters from './components/LeavePolicyFilters';
import CreateLeavePolicyModal from './modals/CreateLeavePolicyModal';
import { leavePolicyApi } from './utils/leavePolicyApi';
import { useLeavePolicyTableConfig } from './hooks/useLeavePolicyTableConfig';

const LeavePolicyPage = () => {
    const FEATURE_NAME = 'leave-policy';
    const router = useRouter();

    // 1. RBAC Permissions
    const customActions = useMemo(
        () => ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
        []
    );
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, customActions);

    // 2. Cascading Dropdown Schema
    const dropdownFields = useMemo(
        () => ({
            is_active: {
                queryParamKey: 'is_active',
                label: 'Status',
            },
        }),
        []
    );

    // 3. Global Company Context
    const {
        companies,
        companyId: company,
        loading: initLoading,
        handleCompanyChange,
    } = useCompanyFilter(() =>
        leavePolicyApi.getUtils({ static: 'true' }).then((r) => r.companies || [])
    );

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
        leavePolicyApi.getUtils,
        {
            company: { value: company, queryParamKey: 'company_id' },
            is_active: dropdownFields.is_active,
        },
        { defaultPageSize: 20 }
    );

    // 5. Paginated List Fetching
    const {
        dataList: leavePolicies,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList: fetchLeavePolicies,
    } = useFetchList(leavePolicyApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: {
            is_active: activeFilters.is_active || undefined,
            search: activeFilters.search || undefined,
        },
        passAsObject: true,
        autoFetch: !initLoading,
        errorMessage: 'Failed to fetch leave policies.',
    });

    // 6. Record Actions Orchestration
    const createModal = useModal();
    const [submitting, setSubmitting] = useState(false);
    const [formErrors, setFormErrors] = useState({});

    const recordActions = useRecordActions({
        modelName: 'Leave Policy',
        basePath: '/leave-management/leave-policy',
        selectedCompany: company,
        urlCompanyKey: 'company_id',
        deleteApiFn: leavePolicyApi.delete,
        historyApiFn: leavePolicyApi.getHistory,
        modelHistoryApiFn: leavePolicyApi.getHistory,
        recordLabel: (row) => row?.leave_type || `#${row?.id}`,
        onDeleteSuccess: () => {
            fetchLeavePolicies();
        },
    });

    const { columns, actions } = useLeavePolicyTableConfig({
        onView: recordActions.handleView,
        onHistory: recordActions.recordHistoryModal.show,
        onDelete: recordActions.deleteConfirmModal.show,
    });

    const handleCreate = async (payload) => {
        setSubmitting(true);
        setFormErrors({});
        try {
            const res = await leavePolicyApi.create(payload);
            showToast('Leave policy created successfully.', 'success');
            createModal.hide();
            const newId = res?.id || res?.data?.id || res?.leave_policy_id || res?.pk;
            if (newId) {
                router.push(`/leave-management/leave-policy/${newId}?company_id=${company}`);
            } else {
                fetchLeavePolicies();
            }
        } catch (err) {
            showToast(err.message || 'Failed to create leave policy.', 'danger');
            try {
                const parsed = JSON.parse(err.message);
                if (parsed && typeof parsed === 'object') {
                    setFormErrors(parsed);
                }
            } catch (e) {
                // Ignore parse errors
            }
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || initLoading}
                subName="Leave Management"
                title="Leave Policies"
            >
                <PageTitle title="Leave Policies" />

                <Row>
                    <Col xl={12}>
                        <LeavePolicyFilters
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
                            utilsLoading={tableLoading}
                        />

                        <SmartTableSection
                            data={leavePolicies}
                            columns={columns}
                            actions={actions}
                            can={can}
                            pagination={pagination}
                            tableLoading={tableLoading}
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            searchPlaceholder="search by leave type"
                            pageSize={pageSize}
                            onPageSizeChange={handlePageSizeChange}
                            onPageChange={handlePageChange}
                            company={company}
                            isNavigation={true}
                            onRowClick={recordActions.handleView}
                            guideId="leave-policy.list"
                            title="Leave Policies"
                            titleIcon="solar:diploma-verified-broken"
                            className="mt-3"
                        />
                    </Col>
                </Row>

                <CreateLeavePolicyModal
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

export default LeavePolicyPage;
