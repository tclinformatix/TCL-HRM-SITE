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
import { useRecordActions } from '@/hooks/useRecordActions';
import SmartTableSection from '@/components/table/SmartTableSection';
import { showToast } from '@/utils/toast';

// Module Components, Modals, Hook & API
import { employeeEncashmentApi } from './utils/employeeEncashmentApi';
import EmployeeEncashmentFilters from './components/EmployeeEncashmentFilters';
import EncashableSummaryBanner from './components/EncashableSummaryBanner';
import { useEmployeeEncashmentTableConfig } from './hooks/useEmployeeEncashmentTableConfig';
import CreateEncashmentRequestModal from './modals/CreateEncashmentRequestModal';

const FEATURE_NAME = 'employee-encashment';

export default function MyEncashmentRequestsPage() {
    const router = useRouter();

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view', 'create', 'update', 'cancel', 'submit',
    ]);

    // 2. Static Utilities & Encashable Policy Eligibility
    const [staticUtils, setStaticUtils] = useState({
        statusOptions: [],
    });
    const [encashable, setEncashable] = useState(null);
    const [utilsLoading, setUtilsLoading] = useState(true);
    const [encashableLoading, setEncashableLoading] = useState(true);

    const loadEncashable = useCallback(async () => {
        setEncashableLoading(true);
        try {
            const res = await employeeEncashmentApi.getEncashable();
            setEncashable(res?.encashable || null);
        } catch (err) {
            console.error('[MyEncashmentRequestsPage] Failed to fetch encashable info:', err);
        } finally {
            setEncashableLoading(false);
        }
    }, []);

    useEffect(() => {
        const loadStaticUtils = async () => {
            try {
                const res = await employeeEncashmentApi.getUtils({ static: 'true' });
                const statusOptions = Object.entries(res?.status || {}).map(([val, lbl]) => ({
                    value: val,
                    label: lbl,
                }));
                setStaticUtils({ statusOptions });
            } catch (err) {
                console.error('[MyEncashmentRequestsPage] Failed to fetch static utils:', err);
            } finally {
                setUtilsLoading(false);
            }
        };

        loadStaticUtils();
        loadEncashable();
    }, [loadEncashable]);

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
            year: {
                apiKey: 'static',
                queryParamKey: 'year',
                label: 'Year',
                isStatic: true,
            },
        }),
        [staticUtils.statusOptions]
    );

    const {
        appliedFilters,
        handleFilterChange,
        handleClearFilters,
        searchText,
        setSearchText,
        pageNo,
        pageSize,
        activeFilters,
        activeFilterCount,
        patchUrl,
    } = useDependencyDropdowns(employeeEncashmentApi.getUtils, dropdownConfig, {
        defaultPageSize: 20,
    });

    // 4. Paginated List Fetching (Self-service module, no companyId required)
    const {
        dataList: requests,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList,
    } = useFetchList(employeeEncashmentApi.get, {
        requireCompany: false,
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: !utilsLoading && !permissionsLoading,
        errorMessage: 'Failed to fetch encashment requests.',
    });

    // 5. Record Actions (View Navigation only for table rows)
    const createModal = useModal();
    const [submitting, setSubmitting] = useState(false);

    const recordActions = useRecordActions({
        modelName: 'Encashment Request',
        basePath: '/leave-management/my-encashment-requests',
        recordLabel: (row) => `Request #${row?.id} (${row?.number_of_days_requested} Days)`,
    });

    // 6. Table Configuration
    const { columns, actions } = useEmployeeEncashmentTableConfig({
        can,
        onView: recordActions.handleView,
    });

    // 7. Create Handler
    const handleCreate = async (formData) => {
        // Pre-submission validation
        if (encashable) {
            if (encashable.open_request_id) {
                showToast(`You already have an active request in progress (#${encashable.open_request_id}).`, 'warning');
                return;
            }
            if (encashable.can_encash === false) {
                const reasonsText = encashable.reasons && encashable.reasons.length > 0
                    ? encashable.reasons.join('; ')
                    : 'Not eligible for leave encashment under the company policy.';
                showToast(reasonsText, 'warning');
                return;
            }
            if (encashable.max_encashable_days <= 0) {
                showToast('Not enough earned leave balance to encash under the company policy.', 'warning');
                return;
            }
        }

        setSubmitting(true);
        try {
            const res = await employeeEncashmentApi.create(formData);
            showToast('Encashment request submitted successfully.', 'success');
            createModal.hide();
            await loadEncashable();
            if (res && res.id) {
                router.push(`/leave-management/my-encashment-requests/${res.id}`);
            } else {
                fetchList();
            }
        } catch (err) {
            let errorText = err.message || 'Failed to submit encashment request.';
            try {
                const parsed = JSON.parse(err.message);
                if (parsed.non_field_errors) {
                    errorText = Array.isArray(parsed.non_field_errors)
                        ? parsed.non_field_errors.join('; ')
                        : parsed.non_field_errors;
                } else if (parsed.detail || parsed.error) {
                    errorText = parsed.detail || parsed.error;
                }
            } catch (_) {}
            showToast(errorText, 'danger');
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
                subName="Leave Management"
                title="My Encashment Requests"
            >
                <PageTitle title="My Encashment Requests" subName="Leave Management" />

                <Row>
                    <Col xl={12}>
                        {/* Summary & Eligibility Banner */}
                        <EncashableSummaryBanner
                            encashable={encashable}
                            loading={encashableLoading}
                        />

                        {/* High-Density Filters */}
                        <EmployeeEncashmentFilters
                            statusOptions={staticUtils.statusOptions}
                            status={activeFilters.status || ''}
                            year={activeFilters.year || ''}
                            onFilterChange={handleFilterChange}
                            onResetFilters={handleClearFilters}
                            activeFilterCount={activeFilterCount}
                            appliedFilters={appliedFilters}
                            canCreate={can.create}
                            createDisabled={Boolean(encashable && encashable.can_encash === false)}
                            onCreateClick={createModal.show}
                        />

                        {/* Paginated Data Grid */}
                        <SmartTableSection
                            data={requests}
                            columns={columns}
                            actions={actions}
                            can={can}
                            pagination={pagination}
                            tableLoading={tableLoading}
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            pageSize={pageSize}
                            onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
                            onPageChange={(p) => patchUrl({ page: String(p) })}
                            onRowClick={recordActions.handleView}
                            guideId="employee-encashment.list"
                            emptyMessage="No encashment requests found."
                        />
                    </Col>
                </Row>

                {/* Create Request Modal */}
                <CreateEncashmentRequestModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreate}
                    encashable={encashable}
                    submitting={submitting}
                />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
}
