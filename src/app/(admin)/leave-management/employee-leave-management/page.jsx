'use client';

import React, { useMemo, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useRouter } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';
import PageTitle from '@/components/ui/PageTitle';
import SmartTableSection from '@/components/table/SmartTableSection';
import { showToast } from '@/utils/toast';

import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

// Global Hooks
import { useModal } from '@/hooks/useModalView';
import useFetchList from '@/hooks/useFetchList';
import useCompanyFilter from '@/hooks/useCompanyFilter';
import useModulePermissions from '@/hooks/useModulePermissions';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import useRowSelection from '@/hooks/useRowSelection';
import makeSelectionColumn from '@/components/table/SelectionColumn';

// Feature Components & Modals
import LeaveManagementFilters from './components/LeaveManagementFilters';
import CreateLeaveModal from './modals/CreateLeaveModal';
import ExportLeaveSummaryModal from './modals/ExportLeaveSummaryModal';
import BulkLeaveActionModal from './modals/BulkLeaveActionModal';
import { leaveManagementApi } from './utils/leaveManagementApi';
import { useLeaveManagementTableConfig } from './hooks/useLeaveManagementTableConfig';
import { guideAnchor } from '@/guidance/anchor';

const LeaveManagementPage = () => {
    const FEATURE_NAME = 'employee-leave-management';
    const router = useRouter();

    // 1. RBAC Permissions
    const customActions = useMemo(
        () => ['view', 'create', 'update', 'export', 'bulk', 'audit-view', 'audit-view-model'],
        []
    );
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, customActions);

    // 2. Cascading Dropdown Schema
    const dropdownFields = useMemo(
        () => ({
            location: {
                dependsOn: 'company',
                apiKey: 'location',
                queryParamKey: 'location_ids',
                responseKey: 'locations',
                searchParam: 'location_search',
                pageParam: 'location_page',
                label: 'Location',
                valueKey: 'id',
                labelKey: (loc) => loc.location_code ? `${loc.name} (${loc.location_code})` : loc.name,
            },
            employee: {
                dependsOn: 'company',
                optionalDependsOn: ['location'],
                apiKey: 'employee',
                queryParamKey: 'employee_id',
                responseKey: 'employees',
                searchParam: 'employee_search',
                pageParam: 'employees_page',
                label: 'Employee',
                valueKey: 'employee_id',
                labelKey: (emp) => {
                    const nameParts = [emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name].filter(Boolean).join(' ');
                    return `${nameParts || emp.employee_id} (${emp.employee_id})`;
                },
            },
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
        leaveManagementApi.getUtils({ static: 'true' }).then((r) => r.companies || [])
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
        leaveManagementApi.getUtils,
        {
            company: { value: company, queryParamKey: 'company_id' },
            location: dropdownFields.location,
            employee: dropdownFields.employee,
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
        fetchList: fetchLeaveRequests,
    } = useFetchList(leaveManagementApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: {
            location_ids: activeFilters.location_ids || undefined,
            employee_id: activeFilters.employee_id || undefined,
            leave_policy_id: activeFilters.leave_policy_id || undefined,
            status: activeFilters.status || undefined,
            start_date: activeFilters.start_date || undefined,
            end_date: activeFilters.end_date || undefined,
            search: activeFilters.search || undefined,
        },
        passAsObject: true,
        autoFetch: !initLoading,
        errorMessage: 'Failed to fetch leave requests.',
    });

    // 6. Record Actions Orchestration
    const createModal = useModal();
    const exportSummaryModal = useModal();
    const [submitting, setSubmitting] = useState(false);
    const [formErrors, setFormErrors] = useState({});

    // Bulk Action Selection
    const isActionable = (row) => {
        const s = String(row?.status || '').toUpperCase();
        return s !== 'CANCELLED';
    };
    const selection = useRowSelection(leaveRequests, isActionable);
    const bulkActionModal = useModal();
    const [bulkActionType, setBulkActionType] = useState('approve'); // 'approve' | 'reject'

    const handleOpenBulkAction = (action) => {
        if (!can.bulk) {
            showToast('You do not have permission to perform bulk actions.', 'warning');
            return;
        }
        if (!selection.validIds.length) {
            showToast('Please select at least one leave request.', 'warning');
            return;
        }
        setBulkActionType(action);
        bulkActionModal.show();
    };

    const recordActions = useRecordActions({
        modelName: 'Leave Request',
        basePath: '/leave-management/employee-leave-management',
        selectedCompany: company,
        historyApiFn: leaveManagementApi.getHistory,
        modelHistoryApiFn: leaveManagementApi.getHistory,
        recordLabel: (row) =>
            row?.employee?.employee_full_name
                ? `${row.employee.employee_full_name} (${row.employee.employee_id}) - ${row.leave_policy?.leave_type || 'Leave'}`
                : `#${row?.id}`,
    });

    const { columns, actions } = useLeaveManagementTableConfig({
        onView: recordActions.handleView,
        onHistory: recordActions.recordHistoryModal.show,
    });

    const selectionColumns = useMemo(
        () =>
            selection.filterColumns([
                makeSelectionColumn(selection, {
                    ineligibleTitle: 'Cancelled leave requests cannot be acted on.',
                }),
                ...columns,
            ]),
        [columns, selection]
    );

    const handleCreate = async (payload) => {
        setSubmitting(true);
        setFormErrors({});
        try {
            const res = await leaveManagementApi.create(payload);
            showToast('Leave request created successfully.', 'success');
            createModal.hide();
            const newId = res?.id || res?.data?.id || res?.leave_request_id || res?.pk;
            if (newId) {
                router.push(`/leave-management/employee-leave-management/${newId}?company_id=${company}`);
            } else {
                fetchLeaveRequests();
            }
        } catch (err) {
            showToast(err.message || 'Failed to create leave request.', 'danger');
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
                title="Leave Requests"
            >
                <PageTitle title="Leave Management" />

                <Row>
                    <Col xl={12}>
                        <LeaveManagementFilters
                            companyOptions={companies}
                            company={company}
                            onCompanyChange={handleCompanyChange}
                            fields={fields}
                            onFilterChange={handleFilterChange}
                            onResetFilters={handleClearFilters}
                            activeFilterCount={activeFilterCount}
                            appliedFilters={appliedFilters}
                            canCreate={can.create}
                            canExport={Boolean(can.export)}
                            canAuditViewModel={can.auditViewModel}
                            onCreateClick={createModal.show}
                            onExportSummaryClick={exportSummaryModal.show}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                            utilsLoading={tableLoading}
                        />

                        <SmartTableSection
                            data={leaveRequests}
                            columns={selectionColumns}
                            actions={actions}
                            can={can}
                            pagination={pagination}
                            tableLoading={tableLoading}
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            searchPlaceholder="search by name / employee_id / location / department / designation"
                            pageSize={pageSize}
                            onPageSizeChange={handlePageSizeChange}
                            onPageChange={handlePageChange}
                            company={company}
                            onRowClick={recordActions.handleView}
                            guideId="employee-leave-management.list"
                            title="Leave Requests"
                            titleIcon="solar:document-text-broken"
                            className="mt-3"
                            searchActions={
                                company && can.bulk ? (
                                    <AppButton {...guideAnchor('employee-leave-management.multi_select')}
                                        variant={selection.active ? 'danger' : 'outline-primary'}
                                        icon={
                                            selection.active
                                                ? 'solar:close-circle-broken'
                                                : 'solar:checklist-minimalistic-broken'
                                        }
                                        onClick={selection.toggle}
                                    >
                                        {selection.active ? 'Cancel Selection' : 'Multi-Select'}
                                    </AppButton>
                                ) : null
                            }
                            bulkActionsSection={
                                selection.active && can.bulk ? (
                                    <div className="d-flex align-items-center gap-2 flex-wrap">
                                        <span className="fs-13 text-muted">
                                            {selection.validIds.length} request
                                            {selection.validIds.length === 1 ? '' : 's'} selected
                                        </span>
                                        <AppButton {...guideAnchor('employee-leave-management.bulk_approve')}
                                            variant="success"
                                            size="sm"
                                            icon="solar:check-circle-broken"
                                            onClick={() => handleOpenBulkAction('approve')}
                                            disabled={!selection.validIds.length}
                                        >
                                            Bulk Approve
                                        </AppButton>
                                        <AppButton {...guideAnchor('employee-leave-management.bulk_reject')}
                                            variant="danger"
                                            size="sm"
                                            icon="solar:close-circle-broken"
                                            onClick={() => handleOpenBulkAction('reject')}
                                            disabled={!selection.validIds.length}
                                        >
                                            Bulk Reject
                                        </AppButton>
                                    </div>
                                ) : null
                            }
                        />
                    </Col>
                </Row>

                <CreateLeaveModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreate}
                    companies={companies}
                    preselectedCompany={company}
                    submitting={submitting}
                    formErrors={formErrors}
                />

                <ExportLeaveSummaryModal
                    show={exportSummaryModal.open}
                    onHide={exportSummaryModal.hide}
                    companies={companies}
                    selectedCompany={company}
                />

                <BulkLeaveActionModal
                    show={bulkActionModal.open}
                    onHide={bulkActionModal.hide}
                    action={bulkActionType}
                    selectedRows={selection.validRows}
                    onSuccess={() => {
                        selection.clear();
                        fetchLeaveRequests();
                    }}
                />

                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

export default LeaveManagementPage;
