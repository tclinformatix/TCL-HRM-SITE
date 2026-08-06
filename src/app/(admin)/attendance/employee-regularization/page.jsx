'use client';

import { useMemo, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';
import PageTitle from '@/components/ui/PageTitle';
import useModulePermissions from '@/hooks/useModulePermissions';
import useCompanyFilter from '@/hooks/useCompanyFilter';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import useFetchList from '@/hooks/useFetchList';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import SmartTableSection from '@/components/table/SmartTableSection';

// Module specific files
import EmployeeRegularizationFilters from './components/EmployeeRegularizationFilters';
import { employeeRegularizationApi } from './utils/employeeRegularizationApi';
import { useEmployeeRegularizationTableConfig } from './hooks/useEmployeeRegularizationTableConfig';

const EmployeeRegularizationPage = () => {
    const FEATURE_NAME = 'attendance-regularization';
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
        employeeRegularizationApi.getUtils({ static: 'true' })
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
        employeeRegularizationApi.getUtils,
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
        fetchList,
    } = useFetchList(employeeRegularizationApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        search: searchText,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: !initLoading && !!company,
    });

    const recordActions = useRecordActions({
        modelName: 'Employee Regularization',
        basePath: '/attendance/employee-regularization',
        selectedCompany: company,
        deleteApiFn: employeeRegularizationApi.delete,
        historyApiFn: employeeRegularizationApi.getHistory,
        modelHistoryApiFn: employeeRegularizationApi.getHistory,
        recordLabel: (row) => row.regularization_details?.date || `#${row.id}`,
        onDeleteSuccess: () => 
            fetchList({
                companyId: company,
                page: pageNo,
                pageSize: pageSize,
                search: searchText,
                filters: activeFilters,
            }),
    });

    const { columns, actions } = useEmployeeRegularizationTableConfig({
        onView: recordActions.handleView,
        onDelete: recordActions.handleDelete,
        onHistory: recordActions.handleHistory,
    });

    if (permissionsLoading) {
        return null;
    }

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <PageTitle title="Employee Regularization Requests" />

            <Row className="g-3">
                <Col md={12}>
                    <EmployeeRegularizationFilters
                        companyOptions={companies}
                        company={company}
                        onCompanyChange={handleCompanyChange}
                        fields={fields}
                        onFilterChange={handleFilterChange}
                        onResetFilters={handleClearFilters}
                        activeFilterCount={activeFilterCount}
                        appliedFilters={appliedFilters}
                        canAuditViewModel={can.auditViewModel}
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
                        searchPlaceholder="Search by employee id, name"
                        pageSize={pageSize}
                        onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
                        onPageChange={(p) => patchUrl({ page: String(p) })}
                        company={company}
                        onRowClick={recordActions.handleView}
                    />
                </Col>
            </Row>

            <ModuleActionModals recordActions={recordActions} />
        </PageAccessGuard>
    );
};

const ProtectedEmployeeRegularizationPage = () => (
    <ModuleStateGuard>
        <EmployeeRegularizationPage />
    </ModuleStateGuard>
);

export default ProtectedEmployeeRegularizationPage;
