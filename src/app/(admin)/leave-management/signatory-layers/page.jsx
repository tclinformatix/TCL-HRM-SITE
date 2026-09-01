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
import SignatoryLayerFilters from './components/SignatoryLayerFilters';
import CreateSignatoryLayerModal from './modals/CreateSignatoryLayerModal';
import EditSignatoryLayerModal from './modals/EditSignatoryLayerModal';
import { signatoryLayerApi } from './utils/signatoryLayerApi';
import { useSignatoryLayerTableConfig } from './hooks/useSignatoryLayerTableConfig';

const SignatoryLayersPage = () => {
    const FEATURE_NAME = 'leave-signatory-layers';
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
            policy: {
                dependsOn: 'company',
                apiKey: 'leave',
                responseKey: 'leave',
                queryParamKey: 'policy_id',
                label: 'Leave Policy',
                valueKey: 'id',
                labelKey: 'leave_type',
            },
            location: {
                dependsOn: 'company',
                apiKey: 'location',
                responseKey: 'locations',
                queryParamKey: 'location_id',
                label: 'Location',
                valueKey: 'id',
                labelKey: (item) =>
                    item.location_code ? `${item.name} (${item.location_code})` : item.name,
            },
            department: {
                dependsOn: 'company',
                optionalDependsOn: 'location',
                apiKey: 'department',
                responseKey: 'departments',
                pageParam: 'departments_page',
                queryParamKey: 'department_id',
                label: 'Department',
                valueKey: 'id',
                labelKey: (item) =>
                    item.department_code ? `${item.name} (${item.department_code})` : item.name,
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
        signatoryLayerApi.getUtils({ static: 'true' }).then((r) => r.companies || [])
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
        signatoryLayerApi.getUtils,
        {
            company: { value: company, queryParamKey: 'company_id' },
            policy: dropdownFields.policy,
            location: dropdownFields.location,
            department: dropdownFields.department,
        },
        { defaultPageSize: 20 }
    );

    // 5. Paginated List Fetching
    const {
        dataList: layersList,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList: fetchLayers,
    } = useFetchList(signatoryLayerApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: !initLoading,
        errorMessage: 'Failed to fetch signatory layers.',
    });

    // 6. Record Actions Orchestration
    const createModal = useModal();
    const editModal = useModal();
    const [selectedLayerForEdit, setSelectedLayerForEdit] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const recordActions = useRecordActions({
        modelName: 'Signatory Layer',
        basePath: '/leave-management/signatory-layers',
        selectedCompany: company,
        urlCompanyKey: 'company_id',
        deleteApiFn: signatoryLayerApi.delete,
        historyApiFn: signatoryLayerApi.getHistory,
        modelHistoryApiFn: () => signatoryLayerApi.getHistory(null),
        recordLabel: (row) =>
            row?.company_leave_policy?.leave_type
                ? `Layer ${row.signatory_layer} (${row.company_leave_policy.leave_type})`
                : `Layer ${row?.signatory_layer || row?.id}`,
        onDeleteSuccess: () => {
            fetchLayers();
        },
    });

    const handleOpenEdit = (row) => {
        setSelectedLayerForEdit(row);
        editModal.show();
    };

    const { columns, actions } = useSignatoryLayerTableConfig({
        can,
        onView: recordActions.handleView,
        onEdit: handleOpenEdit,
        onHistory: recordActions.recordHistoryModal.show,
        onDelete: recordActions.deleteConfirmModal.show,
    });

    const handleCreate = async (payload) => {
        setSubmitting(true);
        try {
            const res = await signatoryLayerApi.create(payload);
            showToast('Signatory layer created successfully.', 'success');
            createModal.hide();
            const newId = res?.id || res?.data?.id || res?.pk;
            if (newId) {
                router.push(`/leave-management/signatory-layers/${newId}?company_id=${company}`);
            } else {
                fetchLayers();
            }
        } catch (err) {
            showToast(err.message || 'Failed to create signatory layer.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleUpdate = async (id, payload) => {
        setSubmitting(true);
        try {
            await signatoryLayerApi.update(id, payload);
            showToast('Signatory layer updated successfully.', 'success');
            editModal.hide();
            setSelectedLayerForEdit(null);
            fetchLayers();
        } catch (err) {
            showToast(err.message || 'Failed to update signatory layer.', 'danger');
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
                title="Signatory Layers"
            >
                <PageTitle title="Signatory Layers" />

                <Row>
                    <Col xl={12}>
                        <SignatoryLayerFilters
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
                            data={layersList}
                            columns={columns}
                            actions={actions}
                            can={can}
                            pagination={pagination}
                            tableLoading={tableLoading}
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            searchPlaceholder="Search by leave type, location name, department name, signatory name, signatory id"
                            pageSize={pageSize}
                            onPageSizeChange={handlePageSizeChange}
                            onPageChange={handlePageChange}
                            company={company}
                            isNavigation={true}
                            onRowClick={recordActions.handleView}
                            title="Signatory Layers"
                            titleIcon="solar:layers-minimalistic-broken"
                            className="mt-3"
                            emptyText="No signatory layers found."
                            selectCompanyText="Select a company to load signatory layers."
                        />
                    </Col>
                </Row>

                {/* Create Modal */}
                <CreateSignatoryLayerModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreate}
                    companies={companies}
                    preselectedCompany={company}
                    submitting={submitting}
                />

                {/* Edit Modal */}
                <EditSignatoryLayerModal
                    show={editModal.open}
                    onHide={() => {
                        editModal.hide();
                        setSelectedLayerForEdit(null);
                    }}
                    onSubmit={handleUpdate}
                    record={selectedLayerForEdit}
                    submitting={submitting}
                />

                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

export default SignatoryLayersPage;
