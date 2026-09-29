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
import useRecordActions from '@/hooks/useRecordActions';
import SmartTableSection from '@/components/table/SmartTableSection';
import { showToast } from '@/utils/toast';

// Module-Specific API, Components, Modals, and Table Config
import { myResignationRequestApi } from './utils/myResignationRequestApi';
import MyResignationRequestFilters from './components/MyResignationRequestFilters';
import { useMyResignationRequestTableConfig } from './hooks/useMyResignationRequestTableConfig';
import CreateMyResignationRequestModal from './modals/CreateMyResignationRequestModal';

const FEATURE_NAME = 'employee-resignation-request';

export default function MyResignationRequestsPage() {
    const router = useRouter();

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view', 'create', 'update', 'cancel', 'submit',
    ]);

    // 2. Static Utilities (Reasons, Statuses, Notice Types)
    const [staticUtils, setStaticUtils] = useState({
        reasonOptions: [],
        statusOptions: [],
        noticePeriodOptions: [],
    });
    const [utilsLoading, setUtilsLoading] = useState(true);

    useEffect(() => {
        const loadStaticUtils = async () => {
            try {
                const res = await myResignationRequestApi.getUtils({ static: 'true' });
                const reasonOptions = Object.entries(res?.resignation_reason || {}).map(([val, lbl]) => ({
                    value: val,
                    label: lbl,
                }));
                const statusOptions = Object.entries(res?.status || {}).map(([val, lbl]) => ({
                    value: val,
                    label: lbl,
                }));
                const userCompanyId = res?.company_id || res?.companies?.[0]?.id || '';
                let policyList = [];
                try {
                    const polRes = await myResignationRequestApi.getUtils({
                        ...(userCompanyId ? { company_id: userCompanyId } : {}),
                        resignation_policy: 'true',
                    });
                    policyList = polRes?.resignation_policy?.results || (Array.isArray(polRes?.resignation_policy) ? polRes.resignation_policy : []);
                } catch {}

                const noticePeriodOptions = policyList.length > 0
                    ? policyList.map((p) => ({
                          value: String(p.id),
                          label: p.notice_period_name
                              ? `${p.notice_period_name} (${p.notice_period_days ?? 30} Days)`
                              : `Policy #${p.id} (${p.notice_period_days ?? 30} Days)`,
                      }))
                    : Object.entries(res?.notice_period || {}).map(([val, lbl]) => ({
                          value: val,
                          label: lbl,
                      }));

                setStaticUtils({ reasonOptions, statusOptions, noticePeriodOptions });
            } catch (err) {
                console.error('[MyResignationRequestsPage] Failed to fetch static utils:', err);
            } finally {
                setUtilsLoading(false);
            }
        };
        loadStaticUtils();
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
    } = useDependencyDropdowns(myResignationRequestApi.getUtils, dropdownConfig, {
        defaultPageSize: 20,
    });

    const statusField = fields.find((f) => f.queryParamKey === 'status');

    // 4. Paginated List Fetching (Self-service module, no companyId required)
    const {
        dataList: resignations,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList,
    } = useFetchList(myResignationRequestApi.get, {
        requireCompany: false,
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: !utilsLoading && !permissionsLoading,
        errorMessage: 'Failed to fetch resignation requests.',
    });

    // 5. Record Actions (View Navigation)
    const createModal = useModal();
    const [submitting, setSubmitting] = useState(false);

    const recordActions = useRecordActions({
        modelName: 'Resignation Request',
        basePath: '/offboarding/my-resignation-requests',
        recordLabel: (row) => row?.resignation_reason_display || 'Resignation Request',
    });

    // 6. Table Configuration
    const { columns, actions } = useMyResignationRequestTableConfig({
        can,
        onView: recordActions.handleView,
    });

    // 7. Create Handler
    const handleCreate = async (formData) => {
        setSubmitting(true);
        try {
            const res = await myResignationRequestApi.create(formData);
            showToast('Resignation request submitted successfully.', 'success');
            createModal.hide();
            if (res && res.id) {
                router.push(`/offboarding/my-resignation-requests/${res.id}`);
            } else {
                fetchList(null, pageNo, pageSize, activeFilters);
            }
        } catch (err) {
            showToast(err.message || 'Failed to submit resignation request.', 'danger');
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
                subName="Offboarding"
                title="My Resignation Requests"
            >
                <PageTitle title="My Resignation Requests" />

                <Row>
                    <Col xl={12}>
                        <MyResignationRequestFilters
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
                            title="My Resignation Requests"
                            titleIcon="solar:user-cross-broken"
                            data={resignations}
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
                            emptyText="No resignation requests found."
                        />
                    </Col>
                </Row>

                {/* Create Resignation Modal */}
                <CreateMyResignationRequestModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreate}
                    reasonOptions={staticUtils.reasonOptions}
                    noticePeriodOptions={staticUtils.noticePeriodOptions}
                    submitting={submitting}
                />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
}
