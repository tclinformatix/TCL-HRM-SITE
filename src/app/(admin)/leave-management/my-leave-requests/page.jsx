'use client';

import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useRouter, useSearchParams } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';
import PageTitle from '@/components/ui/PageTitle';
import CardTabs from '@/components/ui/CardTabs';
import SmartTableSection from '@/components/table/SmartTableSection';
import ActionConfirmModal from '@/components/modals/ActionConfirmModal';
import { showToast } from '@/utils/toast';
import { guideAnchor } from '@/guidance/anchor';

// Global Hooks
import { useModal } from '@/hooks/useModalView';
import useFetchList from '@/hooks/useFetchList';
import useCompanyFilter from '@/hooks/useCompanyFilter';
import useModulePermissions from '@/hooks/useModulePermissions';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import useTabState from '@/hooks/useTabState';

// Module Components & Modals
import MyLeaveRequestFilters from './components/MyLeaveRequestFilters';
import LeaveBalanceTab from './components/LeaveBalanceTab';
import CreateLeaveRequestModal from './modals/CreateLeaveRequestModal';
import ViewLeaveRequestModal from './modals/ViewLeaveRequestModal';
import { myLeaveRequestApi } from './utils/myLeaveRequestApi';
import { useMyLeaveRequestTableConfig } from './hooks/useMyLeaveRequestTableConfig';

const MyLeaveRequestsPage = () => {
    const router = useRouter();
    const FEATURE_NAME = 'my-leave-requests';

    // 1. RBAC Permissions
    const customActions = useMemo(
        () => ['view', 'create', 'update', 'cancel', 'export', 'audit-view', 'audit-view-model'],
        []
    );
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, customActions);

    // 2. Cascading Dropdown Schema
    const dropdownFields = useMemo(
        () => ({
            leave_policy: {
                dependsOn: 'company',
                apiKey: 'leave',
                queryParamKey: 'leave_policy_id',
                responseKey: 'leave',
                label: 'Leave Policy',
                valueKey: 'id',
                labelKey: 'leave_type',
            },
            status: {
                apiKey: 'static',
                responseKey: 'status',
                queryParamKey: 'status',
                label: 'Status',
                valueKey: 'id',
                labelKey: 'name',
            },
            start_date: {
                queryParamKey: 'start_date',
                label: 'Start Date',
            },
            end_date: {
                queryParamKey: 'end_date',
                label: 'End Date',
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
        myLeaveRequestApi.getUtils({ static: 'true' }).then((r) => r.companies || [])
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
        myLeaveRequestApi.getUtils,
        {
            company: { value: company, queryParamKey: 'company_id' },
            leave_policy: dropdownFields.leave_policy,
            status: dropdownFields.status,
            start_date: dropdownFields.start_date,
            end_date: dropdownFields.end_date,
        },
        { defaultPageSize: 20 }
    );

    // 5. Paginated List Fetching
    const {
        dataList: leaveRequests,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList: fetchRequests,
    } = useFetchList(myLeaveRequestApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: {
            leave_policy_id: activeFilters.leave_policy_id || undefined,
            status: activeFilters.status || undefined,
            start_date: activeFilters.start_date || undefined,
            end_date: activeFilters.end_date || undefined,
            search: activeFilters.search || undefined,
        },
        passAsObject: true,
        autoFetch: !initLoading,
        errorMessage: 'Failed to fetch leave request records.',
    });

    // 6. Tabs Management
    const [activeTab, setActiveTab] = useTabState('tab', 'requests');
    const [balanceYear, setBalanceYear] = useState(String(new Date().getFullYear()));

    const TABS = useMemo(
        () => [
            {
                eventKey: 'requests',
                label: 'My Requests',
                guideId: 'my-leave-requests.tab.requests',
                icon: 'solar:document-text-broken',
                badge: pagination?.count ?? (leaveRequests?.length || undefined),
            },
            {
                eventKey: 'balance',
                label: 'Leave Balance',
                guideId: 'my-leave-requests.tab.balance',
                icon: 'solar:wallet-money-broken',
            },
        ],
        [pagination?.count, leaveRequests?.length]
    );

    // 7. Modals & Action States
    const createModal = useModal();
    const viewModal = useModal();
    const cancelModal = useModal();

    // `?action=apply` opens the apply form directly.
    //
    // Applying is otherwise modal-only, with no URL that reaches the form, so
    // nothing outside this page could send somebody to it -- which included
    // Nexora AI, whose whole job when it cannot do something itself is to point
    // at the screen that can. The parameter is consumed on arrival so a refresh
    // or a back-button press does not reopen a form the user already closed.
    const searchParams = useSearchParams();
    useEffect(() => {
        if (searchParams.get('action') !== 'apply') return;
        if (permissionsLoading || !can.create) return;

        createModal.show();

        const next = new URLSearchParams(searchParams.toString());
        next.delete('action');
        router.replace(
            `/leave-management/my-leave-requests${next.toString() ? `?${next}` : ''}`,
            { scroll: false },
        );
        // createModal is a fresh object each render, so it is deliberately not a
        // dependency -- including it would reopen the modal on every render.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchParams, permissionsLoading, can.create, router]);

    const [selectedRequest, setSelectedRequest] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [cancelling, setCancelling] = useState(false);
    const [exportingId, setExportingId] = useState(null);
    const [formErrors, setFormErrors] = useState({});

    // 8. Navigation & Action Handlers
    const handleViewRequest = useCallback(
        (record) => {
            if (record?.id) {
                router.push(`/leave-management/my-leave-requests/${record.id}`);
            }
        },
        [router]
    );

    const handleExport = useCallback(
        async (record) => {
            if (!record?.id) return;
            setExportingId(record.id);
            try {
                await myLeaveRequestApi.exportPdf(record.id);
                showToast('Leave request exported successfully.', 'success');
            } catch (err) {
                showToast(err.message || 'Failed to export leave request.', 'danger');
            } finally {
                setExportingId(null);
            }
        },
        []
    );

    const handleOpenCancel = useCallback(
        (record) => {
            setSelectedRequest(record);
            cancelModal.show();
        },
        [cancelModal]
    );

    const handleConfirmCancel = async () => {
        if (!selectedRequest?.id) return;
        setCancelling(true);
        try {
            await myLeaveRequestApi.cancel(selectedRequest.id);
            showToast('Leave request cancelled successfully.', 'success');
            cancelModal.hide();
            fetchRequests();
        } catch (err) {
            showToast(err.message || 'Failed to cancel leave request.', 'danger');
        } finally {
            setCancelling(false);
        }
    };

    const handleCreate = async (data) => {
        setSubmitting(true);
        setFormErrors({});
        try {
            const res = await myLeaveRequestApi.create(data);
            showToast('Leave request applied successfully.', 'success');
            createModal.hide();
            const newId = res?.id || res?.data?.id || res?.leave_request_id || res?.pk;
            if (newId) {
                router.push(`/leave-management/my-leave-requests/${newId}`);
            } else {
                fetchRequests();
            }
        } catch (err) {
            showToast(err.message || 'Failed to submit leave request.', 'danger');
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

    // 9. Table Configuration Hook
    const { columns, actions } = useMyLeaveRequestTableConfig({
        onView: handleViewRequest,
        onCancel: handleOpenCancel,
        onExport: handleExport,
        canExport: can.export,
        exportingId: exportingId,
    });

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || initLoading}
                subName="Leave Management"
                title="My Leave Requests"
            >
                <PageTitle title="My Leave Requests" />

                <Row>
                    <Col xl={12}>
                        {/* 1. Filter Section */}
                        <MyLeaveRequestFilters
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
                            activeTab={activeTab}
                            year={balanceYear}
                            onYearChange={setBalanceYear}
                        />

                        {/* 2. Tab Navigation */}
                        <div className="mt-3">
                            <CardTabs
                                tabs={TABS}
                                activeKey={activeTab}
                                onSelect={setActiveTab}
                            />
                        </div>

                        {/* 3. Tab Content */}
                        {activeTab === 'requests' && (
                            <SmartTableSection
                                data={leaveRequests}
                                columns={columns}
                                actions={actions}
                                can={can}
                                pagination={pagination}
                                tableLoading={tableLoading}
                                searchText={searchText}
                                onSearchChange={setSearchText}
                                searchPlaceholder="search by leave policy type"
                                pageSize={pageSize}
                                onPageSizeChange={handlePageSizeChange}
                                onPageChange={handlePageChange}
                                company={company}
                                onRowClick={handleViewRequest}
                                guideId="my-leave-requests.list"
                                title="Leave Requests"
                                titleIcon="solar:document-text-broken"
                                className="mt-2"
                            />
                        )}

                        {activeTab === 'balance' && (
                            <div {...guideAnchor('my-leave-requests.balance')}>
                                <LeaveBalanceTab
                                    company={company}
                                    year={balanceYear}
                                    onYearChange={setBalanceYear}
                                />
                            </div>
                        )}
                    </Col>
                </Row>

                {/* Create Modal */}
                <CreateLeaveRequestModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreate}
                    companies={companies}
                    preselectedCompany={company}
                    submitting={submitting}
                    formErrors={formErrors}
                />

                {/* View Details Modal */}
                <ViewLeaveRequestModal
                    show={viewModal.open}
                    onHide={viewModal.hide}
                    record={selectedRequest}
                />

                {/* Cancel Confirmation Modal */}
                <ActionConfirmModal
                    show={cancelModal.open}
                    onHide={cancelModal.hide}
                    onConfirm={handleConfirmCancel}
                    actionName="Cancel Request"
                    variant="danger"
                    icon="solar:close-circle-broken"
                    message="Are you sure you want to cancel this leave application?"
                    itemName={
                        selectedRequest
                            ? `${selectedRequest.leave_policy?.leave_type || 'Leave Application'} #${selectedRequest.id} (${selectedRequest.leave_start_date} to ${selectedRequest.leave_end_date})`
                            : ''
                    }
                    submitting={cancelling}
                />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

export default MyLeaveRequestsPage;
