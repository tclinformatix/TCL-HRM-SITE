'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useRouter, useSearchParams } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';
import PageTitle from '@/components/ui/PageTitle';
import { useModal } from '@/hooks/useModalView';
import useModulePermissions from '@/hooks/useModulePermissions';
import useCompanyFilter from '@/hooks/useCompanyFilter';
import useFetchList from '@/hooks/useFetchList';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import useUrlFilter from '@/hooks/useUrlFilter';
import useDebounceSearchSync from '@/hooks/useDebounceSearchSync';
import SmartTableSection from '@/components/table/SmartTableSection';
import { showToast } from '@/utils/toast';

// Module API & Bulk Client
import { companyDepartmentApi, departmentBulkApi } from './utils/companyDepartmentApi';
import CompanyDepartmentFilters from './components/CompanyDepartmentFilters';
import { useCompanyDepartmentTableConfig } from './hooks/useCompanyDepartmentTableConfig';
import CreateCompanyDepartmentModal from './modals/CreateCompanyDepartmentModal';
import BulkCreateDepartmentModal from './modals/BulkCreateDepartmentModal';
import BulkUploadModal from '@/components/bulk/BulkUploadModal';
import BulkJobHistoryModal from '@/components/bulk/BulkJobHistoryModal';
import AssignEmployeeModal from './modals/AssignEmployeeModal';
import BulkAssignEmployeesModal from '@/components/modals/BulkAssignEmployeesModal';

const FEATURE_NAME = 'company-department';

export default function CompanyDepartmentManagementPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const patchUrl = useUrlFilter();

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view', 'create', 'update', 'delete', 'assign', 'audit-view', 'audit-view-model',
        'bulk-upload-excel', 'bulk-upload-csv', 'bulk-upload-json'
    ]);

    // 2. Global Company Filter
    const {
        companies,
        companyId: company,
        loading: initLoading,
        handleCompanyChange,
    } = useCompanyFilter(() =>
        companyDepartmentApi.getUtils({ static: 'true' }).then((r) => r.companies || [])
    );

    // 3. Dynamic Utils Metadata (Locations & Department Types for selected Company)
    const [utilsLoading, setUtilsLoading] = useState(false);
    const [utilsData, setUtilsData] = useState({
        locations: [],
        departmentTypes: [],
    });

    const loadUtils = useCallback(async (selectedCompanyId) => {
        if (!selectedCompanyId) {
            setUtilsData({ locations: [], departmentTypes: [] });
            return;
        }

        setUtilsLoading(true);
        try {
            const res = await companyDepartmentApi.getUtils({
                company_id: selectedCompanyId,
                location: 'true',
                department_type: 'true',
            }).catch(() => ({}));

            const locs = (res?.locations?.results || res?.locations || []).map((l) => ({
                value: String(l.id),
                label: l.location_code ? `${l.name} (${l.location_code})` : l.name,
            }));

            const dTypes = (res?.department_types?.results || res?.department_types || []).map((t) => ({
                value: String(t.id),
                label: t.department_type || t.name,
            }));

            setUtilsData({
                locations: locs,
                departmentTypes: dTypes,
            });
        } catch (err) {
            console.error('[CompanyDepartmentPage] Failed to fetch utils:', err);
        } finally {
            setUtilsLoading(false);
        }
    }, []);

    useEffect(() => {
        if (company) {
            loadUtils(company);
        }
    }, [company, loadUtils]);

    // 4. URL Search, Filters & Pagination Parameters
    const pageNo = Number(searchParams.get('page')) || 1;
    const pageSize = Number(searchParams.get('page_size')) || 20;
    const urlSearch = searchParams.get('search') || '';
    const urlLocationId = searchParams.get('location_id') || '';
    const urlDepartmentTypeId = searchParams.get('department_type_id') || '';

    const [searchText, setSearchText] = useState(urlSearch);

    useEffect(() => {
        setSearchText(urlSearch);
    }, [urlSearch]);

    useDebounceSearchSync(searchText, patchUrl);

    const activeFilters = useMemo(() => {
        const filters = {};
        if (urlSearch) filters.search = urlSearch;
        if (urlLocationId) filters.location_id = urlLocationId;
        if (urlDepartmentTypeId) filters.department_type_id = urlDepartmentTypeId;
        return filters;
    }, [urlSearch, urlLocationId, urlDepartmentTypeId]);

    // 5. Paginated List Fetching
    const {
        dataList: departments,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList: fetchDepartments,
    } = useFetchList(companyDepartmentApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: Boolean(company) && !initLoading,
        errorMessage: 'Failed to fetch company departments.',
    });

    // 6. Modals & Actions Setup
    const createModal = useModal();
    const bulkCreateModal = useModal();
    const bulkUploadModal = useModal();
    const bulkHistoryModal = useModal();
    const assignModal = useModal();
    const bulkAssignModal = useModal();
    const [selectedDepartmentForAction, setSelectedDepartmentForAction] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const handleCreateDepartment = async (payload) => {
        setSubmitting(true);
        try {
            const res = await companyDepartmentApi.create(payload);
            showToast('Company department created successfully.', 'success');
            createModal.hide();
            if (res && res.id) {
                router.push(`/business-company/company-department/${res.id}`);
            } else {
                fetchDepartments(company, pageNo, pageSize, activeFilters);
            }
        } catch (err) {
            showToast(err.message || 'Failed to create company department.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleBulkCreateDepartments = async (payload) => {
        setSubmitting(true);
        try {
            const res = await companyDepartmentApi.bulkCreate(payload);
            const count = Array.isArray(res) ? res.length : (res?.created?.length || 'Multiple');
            showToast(`${count} department(s) created successfully.`, 'success');
            bulkCreateModal.hide();
            fetchDepartments(company, pageNo, pageSize, activeFilters);
        } catch (err) {
            showToast(err.message || 'Failed to bulk create departments.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleAssignEmployee = async (payload) => {
        setSubmitting(true);
        try {
            const res = await companyDepartmentApi.assignEmployee(payload);
            showToast(res?.message || 'Employee assigned to department successfully.', 'success');
            assignModal.hide();
            setSelectedDepartmentForAction(null);
            const targetId = payload?.department_id || res?.data?.department || res?.department_id;
            if (targetId) {
                const companyQuery = company ? `?company=${company}` : '';
                router.push(`/business-company/company-department/${targetId}${companyQuery}`);
            } else {
                fetchDepartments(company, pageNo, pageSize, activeFilters);
            }
        } catch (err) {
            showToast(err.message || 'Failed to assign employee.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleBulkAssignEmployees = async (payload) => {
        setSubmitting(true);
        try {
            const res = await companyDepartmentApi.bulkAssignEmployees(payload);
            showToast(res?.message || 'Employees assigned to department successfully.', 'success');
            bulkAssignModal.hide();
            setSelectedDepartmentForAction(null);
            const targetId = payload?.department_id || res?.data?.department || res?.department_id;
            if (targetId) {
                const companyQuery = company ? `?company=${company}` : '';
                router.push(`/business-company/company-department/${targetId}${companyQuery}`);
            } else {
                fetchDepartments(company, pageNo, pageSize, activeFilters);
            }
        } catch (err) {
            showToast(err.message || 'Failed to bulk assign employees.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // 7. Record Actions Orchestration
    const recordActions = useRecordActions({
        modelName: 'Company Department',
        basePath: '/business-company/company-department',
        selectedCompany: company,
        deleteApiFn: companyDepartmentApi.delete,
        historyApiFn: companyDepartmentApi.getHistory,
        modelHistoryApiFn: companyDepartmentApi.getModelHistory,
        recordLabel: (row) => row?.name || 'Company Department',
        onDeleteSuccess: () => {
            fetchDepartments(company, pageNo, pageSize, activeFilters);
        },
    });

    // 8. Table Configuration
    const { columns, actions } = useCompanyDepartmentTableConfig({
        can,
        onView: recordActions.handleView,
        onHistory: recordActions.recordHistoryModal.show,
    });

    const handleFilterChange = (key, value) => {
        patchUrl({ [key]: value || undefined, page: '1' });
    };

    const handleResetFilters = () => {
        patchUrl({ location_id: undefined, department_type_id: undefined, page: '1' });
    };

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || initLoading}
                subName="Business & Company"
                title="Company Department Management"
            >
                <PageTitle title="Company Department Management" />

                <Row>
                    <Col xl={12}>
                        <CompanyDepartmentFilters
                            companyOptions={companies}
                            company={company}
                            onCompanyChange={handleCompanyChange}
                            filters={activeFilters}
                            onFilterChange={handleFilterChange}
                            onResetFilters={handleResetFilters}
                            locationOptions={utilsData.locations}
                            departmentTypeOptions={utilsData.departmentTypes}
                            canCreate={can.create}
                            onCreateClick={createModal.show}
                            onBulkCreateClick={bulkCreateModal.show}
                            can={can}
                            onBulkUpload={bulkUploadModal.show}
                            onBulkHistory={bulkHistoryModal.show}
                            canAssign={can.assign}
                            onBulkAssignClick={() => {
                                setSelectedDepartmentForAction(null);
                                bulkAssignModal.show();
                            }}
                            canAuditViewModel={can.auditViewModel}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                            utilsLoading={utilsLoading || initLoading}
                        />

                        <SmartTableSection
                            guideId="company-department.list"
                            title="Company Departments"
                            titleIcon="solar:buildings-2-bold-duotone"
                            data={departments}
                            columns={columns}
                            actions={actions}
                            can={can}
                            searchPlaceholder="Search by department name, code, location, prefix, type..."
                            pagination={pagination}
                            tableLoading={tableLoading}
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            pageSize={pageSize}
                            onPageSizeChange={(size) =>
                                patchUrl({
                                    page_size: String(size),
                                    page: '1',
                                })
                            }
                            onPageChange={(p) => patchUrl({ page: String(p) })}
                            company={company}
                            onRowClick={recordActions.handleView}
                            rowClassName="entity-list-row cursor-pointer"
                            emptyText="No company departments found."
                        />
                    </Col>
                </Row>

                {/* Single Create Modal */}
                <CreateCompanyDepartmentModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreateDepartment}
                    companies={companies}
                    preselectedCompany={company}
                    submitting={submitting}
                />

                {/* Bulk Create (Manual Batch Entry Form) */}
                <BulkCreateDepartmentModal
                    guideId="company-department.bulk-create"
                    show={bulkCreateModal.open}
                    onHide={bulkCreateModal.hide}
                    onSubmit={handleBulkCreateDepartments}
                    companies={companies}
                    preselectedCompany={company}
                    submitting={submitting}
                />

                {/* Bulk Upload Modal (Excel / CSV / JSON) */}
                <BulkUploadModal
                    show={bulkUploadModal.open}
                    onHide={bulkUploadModal.hide}
                    api={departmentBulkApi}
                    company={company}
                    can={can}
                    title="Bulk Upload Departments"
                    onCompleted={() => fetchDepartments(company, pageNo, pageSize, activeFilters)}
                />

                {/* Bulk Upload History Modal */}
                <BulkJobHistoryModal
                    show={bulkHistoryModal.open}
                    onHide={bulkHistoryModal.hide}
                    api={departmentBulkApi}
                    company={company}
                    title="Department Bulk Upload History"
                />

                {/* Single Assign Employee Modal */}
                <AssignEmployeeModal
                    show={assignModal.open}
                    onHide={() => {
                        assignModal.hide();
                        setSelectedDepartmentForAction(null);
                    }}
                    onSubmit={handleAssignEmployee}
                    targetDepartment={selectedDepartmentForAction}
                    departments={departments}
                    companies={companies}
                    preselectedCompany={company}
                    submitting={submitting}
                />

                {/* Bulk Assign Employees Modal */}
                <BulkAssignEmployeesModal
                    guideId="company-department.bulk-assign"
                    show={bulkAssignModal.open}
                    onHide={() => {
                        bulkAssignModal.hide();
                        setSelectedDepartmentForAction(null);
                    }}
                    onSubmit={handleBulkAssignEmployees}
                    targetType="department"
                    targetEntity={selectedDepartmentForAction}
                    targetOptions={departments}
                    fetchUtils={companyDepartmentApi.getUtils}
                    companies={companies}
                    preselectedCompany={company}
                    submitting={submitting}
                />

                {/* Global Action Modals (Delete Confirm / Record History / Model History) */}
                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
}