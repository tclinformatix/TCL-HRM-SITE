'use client';

import { useMemo, useState, useCallback } from 'react';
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

// Module specific files
import MyRegularizationRequestFilters from './components/MyRegularizationRequestFilters';
import CreateMyRegularizationRequestModal from './modals/CreateMyRegularizationRequestModal';
import { myRegularizationRequestApi } from './utils/myRegularizationRequestApi';
import { useMyRegularizationRequestTableConfig } from './hooks/useMyRegularizationRequestTableConfig';

const MyRegularizationRequestPage = () => {
    const router = useRouter();
    const FEATURE_NAME = 'attendance-regularization-request';
    const customActions = useMemo(() => ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'], []);
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, customActions);

    // 1. Dropdown Filters Schema
    const dropdownFields = useMemo(() => ({
        requested_status: {
            dependsOn: 'company',
            apiKey: 'static',
            queryParamKey: 'requested_status',
            responseKey: 'attendance_choices',
            label: 'Requested Status',
            valueKey: 'value',
            labelKey: 'label',
        },
        status: {
            dependsOn: 'company',
            apiKey: 'static',
            queryParamKey: 'status',
            responseKey: 'status',
            label: 'Status',
            valueKey: 'value',
            labelKey: 'label',
        },
        start_date: {
            queryParamKey: 'start_date',
            label: 'Start Date',
        },
        end_date: {
            queryParamKey: 'end_date',
            label: 'End Date',
        },
    }), []);

    // 2. Global Company Filter Context
    const {
        companies,
        companyId: company,
        loading: initLoading,
        handleCompanyChange,
    } = useCompanyFilter(() => 
        myRegularizationRequestApi.getUtils({ static: 'true' })
            .then((r) => r.companies || [])
            .catch((err) => {
                console.error('Failed to load companies context', err);
                return [];
            })
    );

    // 3. Cascading Dropdowns & URL sync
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
        myRegularizationRequestApi.getUtils,
        {
            company: { value: company, queryParamKey: 'company_id' },
            requested_status: dropdownFields.requested_status,
            status: dropdownFields.status,
            start_date: dropdownFields.start_date,
            end_date: dropdownFields.end_date,
        },
        { defaultPageSize: 10 }
    );

    // 4. Paginated List Fetching
    const {
        dataList,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList,
    } = useFetchList(myRegularizationRequestApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: !initLoading && !!company,
    });

    const createModal = useModal();
    const [submittingCreate, setSubmittingCreate] = useState(false);

    // 5. Create Request Handler
    const handleCreate = async (payload) => {
        setSubmittingCreate(true);
        try {
            const res = await myRegularizationRequestApi.create(payload);
            showToast('Regularization request submitted successfully', 'success');
            createModal.hide();
            if (res && res.id) {
                router.push(`/attendance/my-regularization-request/${res.id}`);
            } else {
                fetchList({
                    companyId: company,
                    page: pageNo,
                    pageSize: pageSize,
                    filters: activeFilters,
                });
            }
        } catch (err) {
            showToast(err.message || 'Failed to submit regularization request', 'danger');
        } finally {
            setSubmittingCreate(false);
        }
    };

    const recordActions = useRecordActions({
        modelName: 'My Regularization Request',
        basePath: '/attendance/my-regularization-request',
        selectedCompany: company,
        deleteApiFn: myRegularizationRequestApi.delete,
        historyApiFn: myRegularizationRequestApi.getHistory,
        modelHistoryApiFn: myRegularizationRequestApi.getHistory,
        recordLabel: (row) => row.regularization_details?.date || `#${row.id}`,
        onDeleteSuccess: () => 
            fetchList({
                companyId: company,
                page: pageNo,
                pageSize: pageSize,
                filters: activeFilters,
            }),
    });

    const { columns, actions } = useMyRegularizationRequestTableConfig({
        onView: recordActions.handleView,
        onHistory: recordActions.recordHistoryModal.show,
        onDelete: recordActions.deleteConfirmModal.show,
    });

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || initLoading}
                subName="Regularization"
                title="My Regularization Request"
            >
                <PageTitle title="My Regularization Request" />

                <Row>
                    <Col xl={12}>
                        <MyRegularizationRequestFilters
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
                            pageSize={pageSize}
                            onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
                            onPageChange={(p) => patchUrl({ page: String(p) })}
                            company={company}
                            onRowClick={recordActions.handleView}
                        />
                    </Col>
                </Row>

                <CreateMyRegularizationRequestModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreate}
                    companies={companies}
                    preselectedCompany={company}
                    submitting={submittingCreate}
                />

                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

export default MyRegularizationRequestPage;
