'use client';

import React, { useMemo, useState } from 'react';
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
import { resignationPolicyApi } from './utils/resignationPolicyApi';
import ResignationPolicyFilters from './components/ResignationPolicyFilters';
import { useResignationPolicyTableConfig } from './hooks/useResignationPolicyTableConfig';
import CreateResignationPolicyModal from './modals/CreateResignationPolicyModal';
import EditResignationPolicyModal from './modals/EditResignationPolicyModal';
import ResignationPolicyDetailsModal from './modals/ResignationPolicyDetailsModal';

const FEATURE_NAME = 'company-resignation-policy-settings';

export default function ResignationPolicyPage() {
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
    } = useCompanyFilter(async () => {
        const res = await resignationPolicyApi.getUtils({ static: 'true' });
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
    } = useDependencyDropdowns(resignationPolicyApi.getUtils, dropdownConfig, {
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
    } = useFetchList(resignationPolicyApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: Boolean(company) && !companyLoading,
        errorMessage: 'Failed to fetch resignation policies.',
    });

    // 5. Modal Controllers
    const createModal = useModal();
    const editModal = useModal();
    const detailsModal = useModal();

    const [selectedPolicy, setSelectedPolicy] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    // 6. Record Actions (Row History, Model History, Delete Confirm)
    const recordActions = useRecordActions({
        modelName: 'Resignation Policy',
        selectedCompany: company,
        urlCompanyKey: 'company_id',
        deleteApiFn: resignationPolicyApi.delete,
        historyApiFn: resignationPolicyApi.getHistory,
        modelHistoryApiFn: resignationPolicyApi.getModelHistory,
        recordLabel: (row) => row?.notice_period_name || `#${row?.id}`,
        onDeleteSuccess: () => {
            if (detailsModal.open) detailsModal.hide();
            fetchList(company, pageNo, pageSize, activeFilters);
        },
    });

    // Handlers
    const handleView = (row) => {
        setSelectedPolicy(row);
        detailsModal.show();
    };

    const handleEdit = (row) => {
        setSelectedPolicy(row);
        editModal.show();
    };

    const handleDelete = (row) => {
        recordActions.deleteConfirmModal.show(row);
    };

    const handleHistory = (row) => {
        recordActions.recordHistoryModal.show(row);
    };

    const handleCreate = async (payload) => {
        setSubmitting(true);
        try {
            await resignationPolicyApi.create(payload);
            showToast('Resignation policy created successfully.', 'success');
            createModal.hide();
            fetchList(company, pageNo, pageSize, activeFilters);
        } catch (err) {
            showToast(err.message || 'Failed to create resignation policy.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleUpdate = async (id, payload) => {
        setSubmitting(true);
        try {
            const updated = await resignationPolicyApi.update(id, payload);
            showToast('Resignation policy updated successfully.', 'success');
            editModal.hide();
            // Update selected policy if it was currently in view
            if (selectedPolicy && selectedPolicy.id === id) {
                setSelectedPolicy((prev) => ({
                    ...prev,
                    ...payload,
                    ...(updated || {}),
                }));
            }
            fetchList(company, pageNo, pageSize, activeFilters);
        } catch (err) {
            showToast(err.message || 'Failed to update resignation policy.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // 7. Table Configuration
    const { columns, actions } = useResignationPolicyTableConfig({
        can,
        onView: handleView,
        onEdit: handleEdit,
        onDelete: handleDelete,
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
                title="Resignation Policy"
            >
                <PageTitle title="Resignation Policy" />

                <Row>
                    <Col xl={12}>
                        {/* Filters & Actions Header */}
                        <ResignationPolicyFilters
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
                            title="Resignation Policies"
                            titleIcon="solar:shield-check-broken"
                            data={policies}
                            columns={columns}
                            actions={actions}
                            can={can}
                            searchPlaceholder="search by notice period name"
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
                            emptyText="No resignation policies found for the selected company."
                        />
                    </Col>
                </Row>

                {/* Create Policy Modal */}
                <CreateResignationPolicyModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreate}
                    companies={companies}
                    preselectedCompany={company}
                    submitting={submitting}
                />

                {/* Edit Policy Modal */}
                <EditResignationPolicyModal
                    show={editModal.open}
                    onHide={editModal.hide}
                    onSubmit={handleUpdate}
                    record={selectedPolicy}
                    submitting={submitting}
                />

                {/* Details Modal (Opens instantly on row click) */}
                <ResignationPolicyDetailsModal
                    show={detailsModal.open}
                    onHide={detailsModal.hide}
                    detail={selectedPolicy}
                    can={can}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                    onHistory={handleHistory}
                />

                {/* Action Modals (Delete Confirm, Record History, Model History) */}
                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
}
