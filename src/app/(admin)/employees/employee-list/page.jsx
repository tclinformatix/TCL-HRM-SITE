'use client';

import { useMemo, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useRouter } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';
import PageTitle from '@/components/ui/PageTitle';
import useModulePermissions from '@/hooks/useModulePermissions';
import useCompanyFilter from '@/hooks/useCompanyFilter';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import useFetchList from '@/hooks/useFetchList';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import { useModal } from '@/hooks/useModalView';
import { employeeApi, employeeBulkApi } from './utils/employeeApi';
import EmployeeFilters from './components/EmployeeFilters';
import SmartTableSection from '@/components/table/SmartTableSection';
import { useEmployeeTableConfig } from './hooks/useEmployeeTableConfig';
import ExportEmployeeReportModal from './modals/ExportEmployeeReportModal';
import BulkUploadModal from '@/components/bulk/BulkUploadModal';
import BulkJobHistoryModal from '@/components/bulk/BulkJobHistoryModal';

const EmployeeListPage = () => {
    const FEATURE_NAME = 'employee-list';
    const router = useRouter();
    const [showExportModal, setShowExportModal] = useState(false);
    const bulkUploadModal = useModal();
    const bulkHistoryModal = useModal();

    // ── 1. RBAC Permissions ──────────────────────────────────────────────────
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'export', 'excel_export',
        'bulk-upload-excel', 'bulk-upload-csv', 'bulk-upload-json',
    ]);

    // ── 2. Cascading Dropdown Schema ──────────────────────────────────────────
    const dropdownFields = useMemo(() => ({
        location: {
            dependsOn: 'company',
            apiKey: 'location',
            queryParamKey: 'location_id',
            responseKey: 'locations',
            searchParam: 'location_search',
            pageParam: 'location_page',
            label: 'Location',
            valueKey: 'id',
            labelKey: 'name',
        },
        department: {
            dependsOn: 'company',
            optionalDependsOn: ['location'],
            apiKey: 'department',
            queryParamKey: 'department_id',
            responseKey: 'departments',
            searchParam: 'department_search',
            pageParam: 'department_page',
            label: 'Department',
            valueKey: 'id',
            labelKey: 'name',
        },
        designation: {
            dependsOn: 'company',
            apiKey: 'designation',
            queryParamKey: 'designation_id',
            responseKey: 'designations',
            searchParam: 'designation_search',
            pageParam: 'designation_page',
            label: 'Designation',
            valueKey: 'id',
            labelKey: 'title',
        },
        status: {
            apiKey: 'static',
            responseKey: 'status',
            queryParamKey: 'status',
            label: 'Status',
            valueKey: 'id',
            labelKey: 'name',
            options: [
                { id: 'Active', name: 'Active', value: 'Active', label: 'Active' },
                { id: 'Inactive', name: 'Inactive', value: 'Inactive', label: 'Inactive' },
                { id: 'On Leave', name: 'On Leave', value: 'On Leave', label: 'On Leave' },
                { id: 'Resigned', name: 'Resigned', value: 'Resigned', label: 'Resigned' },
                { id: 'Terminated', name: 'Terminated', value: 'Terminated', label: 'Terminated' },
                { id: 'Retired', name: 'Retired', value: 'Retired', label: 'Retired' },
            ],
        },
    }), []);

    // ── 3. Global Company Context ─────────────────────────────────────────────
    const {
        companies,
        companyId: company,
        loading: initLoading,
        handleCompanyChange,
    } = useCompanyFilter(
        () => employeeApi.getUtils({ static: 'true' }).then((r) => r.companies || []),
        { urlKey: 'company_id' }
    );

    // ── 4. Setup cascading dropdown filters & standard URL sync ──────────────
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
        employeeApi.getUtils,
        {
            company: {
                value: company,
                queryParamKey: 'company_id',
            },
            location: dropdownFields.location,
            department: dropdownFields.department,
            designation: dropdownFields.designation,
            status: dropdownFields.status,
        },
        {
            defaultPageSize: 20,
        }
    );

    // ── 5. Fetch Paginated Employees List ──────────────────────────────────────
    const {
        dataList: employees,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList: fetchEmployees,
    } = useFetchList(employeeApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: {
            location_id: activeFilters.location_id || undefined,
            department_id: activeFilters.department_id || undefined,
            designation_id: activeFilters.designation_id || undefined,
            status: activeFilters.status || undefined,
            search: activeFilters.search || undefined,
        },
        passAsObject: true,
        autoFetch: !initLoading,
        errorMessage: 'Failed to fetch employees.',
    });

    // ── 6. Modals & Row Actions Setup ─────────────────────────────────────────
    const recordActions = useRecordActions({
        modelName: 'Employee',
        basePath: '/employees',
        selectedCompany: company,
        deleteApiFn: employeeApi.delete,
        historyApiFn: employeeApi.getHistory,
        modelHistoryApiFn: employeeApi.getHistory,
        recordLabel: (row) => row?.employee_full_name || row?.employee_id || 'Employee',
        onDeleteSuccess: () => {
            fetchEmployees(company, pageNo, pageSize, activeFilters);
        },
    });

    // ── 7. Table Config ───────────────────────────────────────────────────────
    const { columns, actions } = useEmployeeTableConfig({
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
                subName="Employee Management"
                title="Employee List"
                message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
            >
                <PageTitle title="Employee List" />

                <Row>
                    <Col xl={12}>
                        <EmployeeFilters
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
                            can={can}
                            onCreateClick={() => router.push('/employees/add-employee')}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                            onBulkUpload={bulkUploadModal.openModal}
                            onBulkHistory={bulkHistoryModal.openModal}
                            onExportClick={() => setShowExportModal(true)}
                            utilsLoading={initLoading}
                        />

                        <SmartTableSection
                            data={employees}
                            columns={columns}
                            actions={actions}
                            can={can}
                            searchPlaceholder="Search by employee ID, name..."
                            pagination={pagination}
                            tableLoading={tableLoading}
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            pageSize={pageSize}
                            onPageSizeChange={(size) => patchUrl({
                                page_size: String(size),
                                page: '1',
                            })}
                            onPageChange={(p) => patchUrl({ page: String(p) })}
                            company={company}
                            onRowClick={recordActions.handleView}
                            emptyText="No employees found for this company."
                            selectCompanyText="Select a company to load employees."
                            emptyAction={can.create ? {
                                label: 'Add Employee',
                                icon: 'solar:add-circle-broken',
                                onClick: () => router.push('/employees/add-employee'),
                            } : null}
                        />
                    </Col>
                </Row>

                <ModuleActionModals recordActions={recordActions} />

                <ExportEmployeeReportModal
                    show={showExportModal}
                    onHide={() => setShowExportModal(false)}
                    selectedCompany={company}
                    companies={companies}
                    uiPermissions={can}
                />

                <BulkUploadModal
                    show={bulkUploadModal.open}
                    onHide={bulkUploadModal.hide}
                    api={employeeBulkApi}
                    company={company}
                    title="Bulk Upload Employees"
                    onCompleted={() => fetchEmployees(company, pageNo, pageSize, activeFilters)}
                />

                <BulkJobHistoryModal
                    show={bulkHistoryModal.open}
                    onHide={bulkHistoryModal.hide}
                    api={employeeBulkApi}
                    company={company}
                    title="Employee Bulk Upload History"
                />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

export default EmployeeListPage;
