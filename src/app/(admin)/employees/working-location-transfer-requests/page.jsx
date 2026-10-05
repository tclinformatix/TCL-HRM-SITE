'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useRouter } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';
import PageTitle from '@/components/ui/PageTitle';
import { useModal } from '@/hooks/useModalView';
import useModulePermissions from '@/hooks/useModulePermissions';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import useFetchList from '@/hooks/useFetchList';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import SmartTableSection from '@/components/table/SmartTableSection';
import { showToast } from '@/utils/toast';

// Module-Specific API, Components, Modals, and Table Config
import { workingLocationTransferRequestApi } from './utils/workingLocationTransferRequestApi';
import WorkingLocationTransferRequestFilters from './components/WorkingLocationTransferRequestFilters';
import { useWorkingLocationTransferRequestTableConfig } from './hooks/useWorkingLocationTransferRequestTableConfig';
import CreateWorkingLocationTransferRequestModal from './modals/CreateWorkingLocationTransferRequestModal';

const FEATURE_NAME = 'employee-working-location-transfer-request';

export default function WorkingLocationTransferRequestsPage() {
    const router = useRouter();

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view',
        'create',
        'update',
        'delete',
        'cancel',
        'submit',
        'audit-view',
        'audit-view-model',
    ]);

    // 2. Static Utilities (Companies & Statuses)
    const [staticUtils, setStaticUtils] = useState({
        companies: [],
        statusOptions: [],
    });
    const [utilsLoading, setUtilsLoading] = useState(true);

    useEffect(() => {
        let isCancelled = false;
        const loadStaticUtils = async () => {
            try {
                const res = await workingLocationTransferRequestApi.getUtils({ static: 'true' });
                const companies = res?.companies || [];
                const statusOptions = Object.entries(res?.status || {}).map(([val, lbl]) => ({
                    value: val,
                    label: lbl,
                }));

                if (!isCancelled) {
                    setStaticUtils({ companies, statusOptions });
                }
            } catch (err) {
                console.error('[WorkingLocationTransferRequestsPage] Failed to fetch static utils:', err);
            } finally {
                if (!isCancelled) {
                    setUtilsLoading(false);
                }
            }
        };

        loadStaticUtils();

        return () => {
            isCancelled = true;
        };
    }, []);

    // 3. Dropdown Filters & URL Synchronization
    const dropdownConfig = useMemo(
        () => ({
            status: {
                apiKey: 'static',
                queryParamKey: 'status',
                label: 'Status',
                options: staticUtils.statusOptions,
                isStatic: true,
            },
        }),
        [staticUtils.statusOptions]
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
        patchUrl,
    } = useDependencyDropdowns(workingLocationTransferRequestApi.getUtils, dropdownConfig, {
        defaultPageSize: 20,
    });

    const statusField = fields.find((f) => f.queryParamKey === 'status');

    // 4. Paginated List Fetching (Self-service module, no companyId required in fetch)
    const {
        dataList: transferRequests,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList,
    } = useFetchList(workingLocationTransferRequestApi.get, {
        requireCompany: false,
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: !utilsLoading && !permissionsLoading,
        errorMessage: 'Failed to fetch working location transfer requests.',
    });

    // 5. Record Actions (View Navigation, Delete, History)
    const createModal = useModal();
    const [submitting, setSubmitting] = useState(false);

    const recordActions = useRecordActions({
        modelName: 'Working Location Transfer Request',
        basePath: '/employees/working-location-transfer-requests',
        recordLabel: (row) =>
            row?.transferred_location_details?.name
                ? `Transfer to ${row.transferred_location_details.name}`
                : 'Transfer Request',
        deleteApiFn: workingLocationTransferRequestApi.delete,
        historyApiFn: workingLocationTransferRequestApi.getHistory,
        modelHistoryApiFn: workingLocationTransferRequestApi.getModelHistory,
        onDeleteSuccess: () => fetchList(null, pageNo, pageSize, activeFilters),
    });

    // 6. Table Configuration
    const { columns, actions } = useWorkingLocationTransferRequestTableConfig({
        can,
        onView: recordActions.handleView,
        onHistory: recordActions.recordHistoryModal.show,
    });

    // 7. Create Handler
    const handleCreate = async (formData) => {
        setSubmitting(true);
        try {
            const res = await workingLocationTransferRequestApi.create(formData);
            showToast('Working location transfer request created successfully.', 'success');
            createModal.hide();
            if (res && res.id) {
                router.push(`/employees/working-location-transfer-requests/${res.id}`);
            } else {
                fetchList(null, pageNo, pageSize, activeFilters);
            }
        } catch (err) {
            showToast(err.message || 'Failed to create working location transfer request.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || utilsLoading}
                subName="Employees"
                title="My Working Location Transfer Requests"
            >
                <PageTitle title="My Working Location Transfer Requests" />

                <Row>
                    <Col xl={12}>
                        <WorkingLocationTransferRequestFilters
                            statusOptions={staticUtils.statusOptions}
                            status={statusField?.value || ''}
                            onFilterChange={handleFilterChange}
                            onResetFilters={handleClearFilters}
                            activeFilterCount={activeFilterCount}
                            appliedFilters={appliedFilters}
                            canCreate={can.create}
                            onCreateClick={createModal.show}
                        />

                        <SmartTableSection
                            guideId="employee-working-location-transfer-request.list"
                            title="My Working Location Transfer Requests"
                            titleIcon="solar:map-point-wave-broken"
                            data={transferRequests}
                            columns={columns}
                            actions={actions}
                            can={can}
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
                            onRowClick={recordActions.handleView}
                            rowClassName="entity-list-row cursor-pointer"
                            emptyText="No working location transfer requests found."
                        />
                    </Col>
                </Row>

                {/* Create Request Modal */}
                <CreateWorkingLocationTransferRequestModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreate}
                    companies={staticUtils.companies}
                    submitting={submitting}
                />

                {/* Shared Action Modals (Delete confirmation & Audit history) */}
                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
}
