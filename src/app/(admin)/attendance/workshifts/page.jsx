'use client';

import React, { useMemo, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useRouter } from 'next/navigation';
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

import { workShiftApi } from './utils/workShiftApi';
import { useWorkShiftTableConfig } from './hooks/useWorkShiftTableConfig';
import WorkShiftFilters from './components/WorkShiftFilters';
import CreateWorkShiftModal from './modals/CreateWorkShiftModal';

const WorkShiftsPage = () => {
    const FEATURE_NAME = 'workshifts';
    const router = useRouter();

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME);

    // 2. Cascading Dropdown Schema
    const dropdownFields = useMemo(() => ({
        location: {
            dependsOn: 'company',
            apiKey: 'location',
            queryParamKey: 'location_id',
            responseKey: 'locations',
            searchParam: 'location_search',
            pageParam: 'locations_page',
            label: 'Location',
            valueKey: 'id',
            labelKey: (loc) => `${loc.name} (${loc.location_code || ''})`,
        },
        department: {
            dependsOn: 'company',
            optionalDependsOn: 'location',
            apiKey: 'department',
            queryParamKey: 'department_id',
            responseKey: 'departments',
            searchParam: 'department_search',
            pageParam: 'departments_page',
            label: 'Department',
            valueKey: 'id',
            labelKey: (dept) => `${dept.name} (${dept.department_code || ''})`,
        },
    }), []);

    // 3. Global Company Context
    const {
        companies,
        companyId: company,
        loading: initLoading,
        handleCompanyChange,
    } = useCompanyFilter(() => workShiftApi.getUtils({ static: 'true' }).then((r) => r.companies || []));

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
        workShiftApi.getUtils,
        {
            company: { value: company, queryParamKey: 'company_id' },
            location: dropdownFields.location,
            department: dropdownFields.department,
        },
        { defaultPageSize: 10 }
    );

    // 5. Paginated List Fetching
    const {
        dataList: workShifts,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList: fetchWorkShifts,
    } = useFetchList(workShiftApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: {
            location_id: activeFilters.location_id || undefined,
            department_id: activeFilters.department_id || undefined,
            search: activeFilters.search || undefined,
        },
        passAsObject: true,
        autoFetch: !initLoading,
        errorMessage: 'Failed to fetch work shifts.',
    });

    // 6. Record Actions Orchestration
    const createModal = useModal();
    const [submitting, setSubmitting] = useState(false);

    const recordActions = useRecordActions({
        modelName: 'Work Shift',
        basePath: '/attendance/workshifts',
        selectedCompany: company,
        deleteApiFn: workShiftApi.delete,
        historyApiFn: workShiftApi.getHistory,
        modelHistoryApiFn: workShiftApi.getHistory,
        recordLabel: (row) => row?.name || 'Work Shift',
        onDeleteSuccess: () => {
            fetchWorkShifts();
        },
    });

    const { columns, actions } = useWorkShiftTableConfig({
        onView: recordActions.handleView,
        onHistory: recordActions.recordHistoryModal.show,
        onDelete: recordActions.deleteConfirmModal.show,
    });

    const handleCreate = async (payload) => {
        setSubmitting(true);
        try {
            const res = await workShiftApi.create(payload);
            showToast('Work Shift created successfully.', 'success');
            createModal.hide();
            if (res && res.id) {
                router.push(`/attendance/workshifts/${res.id}?company=${company}`);
            } else {
                fetchWorkShifts();
            }
        } catch (err) {
            showToast(err.message || 'Failed to create Work Shift.', 'danger');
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
                subName="Attendance"
                title="Work Shifts"
            >
                <PageTitle title="Work Shifts" />

                <Row>
                    <Col xl={12}>
                        <WorkShiftFilters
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
                            guideId="workshifts.list"
                            data={workShifts}
                            columns={columns}
                            actions={actions}
                            can={can}
                            pagination={pagination}
                            tableLoading={tableLoading}
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            pageSize={pageSize}
                            searchPlaceholder="search by name, location name, department name"
                            onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
                            onPageChange={(p) => patchUrl({ page: String(p) })}
                            company={company}
                            onRowClick={recordActions.handleView}
                        />
                    </Col>
                </Row>

                <CreateWorkShiftModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreate}
                    companies={companies}
                    preselectedCompany={company}
                    submitting={submitting}
                />

                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

export default WorkShiftsPage;