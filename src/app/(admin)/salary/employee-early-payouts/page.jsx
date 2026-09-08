'use client';

import { useMemo, useState, useCallback } from 'react';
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

import EmployeeEarlyPayoutsFilters from './components/EmployeeEarlyPayoutsFilters';
import CreateEarlyPayoutModal from './modals/CreateEarlyPayoutModal';
import EditEarlyPayoutModal from './modals/EditEarlyPayoutModal';
import { earlyPayoutApi } from './utils/earlyPayoutApi';
import { useEarlyPayoutTableConfig } from './hooks/useEarlyPayoutTableConfig';

const FEATURE_NAME = 'employee-payroll-payment-collection-request';

const EmployeeEarlyPayoutsPage = () => {
    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view',
        'create',
        'update',
        'delete',
        'submit',
        'audit-view-model',
    ]);

    // 2. Cascading Dropdown Schema
    const dropdownFields = useMemo(
        () => ({
            payroll_run: {
                dependsOn: 'company',
                apiKey: 'payroll_run',
                queryParamKey: 'payroll_run_id',
                responseKey: 'payroll_run',
                label: 'Payroll Run',
                valueKey: 'id',
                labelKey: (item) => `${item.run_name} (${item.pay_period__period_name || 'Period'})`,
            },
            employee: {
                dependsOn: 'payroll_run',
                apiKey: 'employee',
                queryParamKey: 'employee_id',
                responseKey: 'employee',
                label: 'Employee',
                valueKey: 'employee__employee_id',
                labelKey: (item) => {
                    const parts = [
                        item.employee__employee_first_name,
                        item.employee__employee_middle_name,
                        item.employee__employee_last_name,
                    ]
                        .filter(Boolean)
                        .map((s) => s.trim());
                    return `${item.employee__employee_id} - ${parts.join(' ')}`;
                },
            },
            status: {
                dependsOn: 'company',
                apiKey: 'static',
                queryParamKey: 'status',
                responseKey: 'status',
                label: 'Status',
                valueKey: 'id',
                labelKey: 'name',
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
        earlyPayoutApi.getUtils({ static: 'true' }).then((r) => r.companies || [])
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
        patchUrl,
    } = useDependencyDropdowns(
        earlyPayoutApi.getUtils,
        {
            company: { value: company, queryParamKey: 'company_id' },
            payroll_run: dropdownFields.payroll_run,
            employee: dropdownFields.employee,
            status: dropdownFields.status,
        },
        { defaultPageSize: 10 }
    );

    // 5. Paginated List Fetching
    const {
        dataList,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList,
    } = useFetchList(earlyPayoutApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: !initLoading,
    });

    // 6. Record Actions Orchestration
    const createModal = useModal();
    const editModal = useModal();
    const [editingRecord, setEditingRecord] = useState(null);
    const [submittingCreate, setSubmittingCreate] = useState(false);
    const [submittingEdit, setSubmittingEdit] = useState(false);

    const recordActions = useRecordActions({
        modelName: 'Early Payout Request',
        basePath: '/salary/employee-early-payouts',
        selectedCompany: company,
        deleteApiFn: earlyPayoutApi.delete,
        historyApiFn: earlyPayoutApi.getHistory,
        modelHistoryApiFn: earlyPayoutApi.getHistory,
        onDeleteSuccess: () => fetchList(company, pageNo, pageSize, activeFilters),
    });

    const handleCreate = async (formData) => {
        setSubmittingCreate(true);
        try {
            await earlyPayoutApi.create(formData);
            showToast('Early payout request created successfully.', 'success');
            createModal.hide();
            fetchList(company, pageNo, pageSize, activeFilters);
        } catch (err) {
            showToast(err.message || 'Failed to create early payout request.', 'danger');
        } finally {
            setSubmittingCreate(false);
        }
    };

    const handleEdit = async (formData) => {
        if (!editingRecord?.id) return;
        setSubmittingEdit(true);
        try {
            await earlyPayoutApi.update(editingRecord.id, formData);
            showToast('Early payout request updated successfully.', 'success');
            editModal.hide();
            setEditingRecord(null);
            fetchList(company, pageNo, pageSize, activeFilters);
        } catch (err) {
            showToast(err.message || 'Failed to update early payout request.', 'danger');
        } finally {
            setSubmittingEdit(false);
        }
    };

    const handleSubmitForApproval = useCallback(
        async (row) => {
            try {
                await earlyPayoutApi.submit(row.id);
                showToast('Request submitted for approval.', 'success');
                fetchList(company, pageNo, pageSize, activeFilters);
            } catch (err) {
                showToast(err.message || 'Failed to submit request.', 'danger');
            }
        },
        [company, pageNo, pageSize, activeFilters, fetchList]
    );

    const handleDownloadPdf = useCallback(async (row) => {
        try {
            await earlyPayoutApi.downloadPdf(row.id, `early_payout_${row.employee_id || row.id}.pdf`);
            showToast('Application PDF downloaded.', 'success');
        } catch (err) {
            showToast(err.message || 'Failed to download application PDF.', 'danger');
        }
    }, []);

    const { columns, actions } = useEarlyPayoutTableConfig({
        onView: recordActions.handleView,
        onEdit: (row) => {
            setEditingRecord(row);
            editModal.show();
        },
        onDelete: recordActions.deleteConfirmModal.show,
        onSubmit: handleSubmitForApproval,
        onDownloadPdf: handleDownloadPdf,
        onHistory: recordActions.recordHistoryModal.show,
    });

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || initLoading}
                subName="Salary Advance"
                title="Employee Early Payouts"
            >
                <PageTitle title="Employee Early Payouts" />

                <Row>
                    <Col xl={12}>
                        <EmployeeEarlyPayoutsFilters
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
                        />

                        <SmartTableSection
                            data={dataList}
                            columns={columns}
                            actions={actions}
                            can={can}
                            pagination={pagination}
                            tableLoading={tableLoading}
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            searchPlaceholder="Search by employee name, ID, payroll run name, pay period name"
                            pageSize={pageSize}
                            onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
                            onPageChange={(p) => patchUrl({ page: String(p) })}
                            company={company}
                            onRowClick={recordActions.handleView}
                        />
                    </Col>
                </Row>

                <CreateEarlyPayoutModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreate}
                    companies={companies}
                    preselectedCompany={company}
                    submitting={submittingCreate}
                />

                <EditEarlyPayoutModal
                    show={editModal.open}
                    onHide={() => {
                        editModal.hide();
                        setEditingRecord(null);
                    }}
                    onSubmit={handleEdit}
                    record={editingRecord}
                    submitting={submittingEdit}
                />

                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

export default EmployeeEarlyPayoutsPage;
