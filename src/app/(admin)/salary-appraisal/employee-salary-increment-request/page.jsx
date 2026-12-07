'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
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

// Module API, Components, and Config
import { employeeSalaryIncrementRequestApi } from './utils/employeeSalaryIncrementRequestApi';
import EmployeeSalaryIncrementRequestFilters from './components/EmployeeSalaryIncrementRequestFilters';
import { useEmployeeSalaryIncrementRequestTableConfig } from './hooks/useEmployeeSalaryIncrementRequestTableConfig';
import CreateSalaryIncrementRequestModal from './modals/CreateSalaryIncrementRequestModal';

const FEATURE_NAME = 'employee-salary-increment-request';

export default function EmployeeSalaryIncrementRequestPage() {
    const router = useRouter();

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view',
        'create',
        'update',
        'delete',
        'submit',
        'cancel',
        'audit-view',
        'audit-view-model',
    ]);

    const [statusOptions, setStatusOptions] = useState([]);

    // 2. Global Company Filter Context & Static Utils
    const {
        companies,
        companyId: company,
        loading: companyLoading,
        handleCompanyChange,
    } = useCompanyFilter(async () => {
        const res = await employeeSalaryIncrementRequestApi.getUtils({ static: 'true' });
        if (res?.status) {
            if (Array.isArray(res.status)) {
                setStatusOptions(res.status);
            } else if (typeof res.status === 'object') {
                setStatusOptions(
                    Object.entries(res.status).map(([k, v]) => ({
                        value: k,
                        label: v,
                    }))
                );
            }
        }
        return res?.companies || [];
    });

    // 3. Dropdowns & URL Synchronization
    const dropdownConfig = useMemo(
        () => ({
            company: {
                value: company,
                queryParamKey: 'company_id',
            },
            status: {
                queryParamKey: 'status',
            },
        }),
        [company]
    );

    const {
        appliedFilters,
        handleClearFilters,
        pageNo,
        pageSize,
        activeFilters,
        activeFilterCount,
        fields,
        handleFilterChange,
        patchUrl,
    } = useDependencyDropdowns(employeeSalaryIncrementRequestApi.getUtils, dropdownConfig, {
        defaultPageSize: 20,
    });

    // 4. Paginated List Fetching
    const {
        dataList: requestsList,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList,
    } = useFetchList(employeeSalaryIncrementRequestApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: !companyLoading,
        errorMessage: 'Failed to fetch salary increment requests.',
    });

    // 5. Modal Controllers & Handlers
    const createModal = useModal();
    const [submitting, setSubmitting] = useState(false);

    // 6. Record Actions (Row History, Model History, Navigation)
    const recordActions = useRecordActions({
        modelName: 'Salary Increment Request',
        basePath: '/salary-appraisal/employee-salary-increment-request',
        selectedCompany: company,
        urlCompanyKey: 'company_id',
        historyApiFn: employeeSalaryIncrementRequestApi.getHistory,
        modelHistoryApiFn: employeeSalaryIncrementRequestApi.getModelHistory,
        recordLabel: (row) =>
            row?.employee_details?.employee_full_name
                ? `${row.employee_details.employee_full_name} (#${row.id})`
                : `Request #${row?.id}`,
    });

    const handleView = (row) => {
        if (!row?.id) return;
        router.push(`/salary-appraisal/employee-salary-increment-request/${row.id}`);
    };

    const handleCreate = async (payload) => {
        setSubmitting(true);
        try {
            const res = await employeeSalaryIncrementRequestApi.create(payload);
            showToast('Salary increment request created successfully.', 'success');
            createModal.hide();
            const newId = res?.id || res?.data?.id || res?.results?.id;
            if (newId) {
                router.push(`/salary-appraisal/employee-salary-increment-request/${newId}`);
            } else {
                fetchList(company, pageNo, pageSize, activeFilters);
            }
        } catch (err) {
            showToast(err.message || 'Failed to create salary increment request.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // 7. Table Configuration (Only View Details & Audit History on list page per Enterprise standard)
    const { columns, actions } = useEmployeeSalaryIncrementRequestTableConfig({
        can,
        onView: handleView,
        onHistory: recordActions.recordHistoryModal.show,
    });

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || companyLoading}
                subName="Promotion and Appraisal"
                title="My Salary Increment Requests"
            >
                <PageTitle title="My Salary Increment Requests" />

                <Row>
                    <Col xl={12}>
                        {/* Filters & Actions Header */}
                        <EmployeeSalaryIncrementRequestFilters
                            companyOptions={companies}
                            company={company}
                            onCompanyChange={handleCompanyChange}
                            statusOptions={statusOptions}
                            status={activeFilters.status || ''}
                            onStatusChange={(val) => handleFilterChange('status', val)}
                            onResetFilters={handleClearFilters}
                            activeFilterCount={activeFilterCount}
                            appliedFilters={appliedFilters}
                            canCreate={can.create}
                            canAuditViewModel={can.auditViewModel}
                            onCreateClick={createModal.show}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                        />

                        {/* Smart Table Section without Search (per module requirements) */}
                        <SmartTableSection
                            title="My Salary Increment Requests"
                            titleIcon="solar:bill-list-broken"
                            data={requestsList}
                            columns={columns}
                            actions={actions}
                            can={can}
                            isNavigation={true}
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
                            company={company}
                            onRowClick={handleView}
                            rowClassName="entity-list-row cursor-pointer"
                            emptyText="No salary increment requests found."
                        />
                    </Col>
                </Row>

                {/* Create Request Modal */}
                <CreateSalaryIncrementRequestModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreate}
                    companies={companies}
                    companyId={company}
                    submitting={submitting}
                />

                {/* Action Modals (Row Audit History, Model History) */}
                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
}
