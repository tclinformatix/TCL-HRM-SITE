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

// Module-Specific API, Components, Modals, and Table Config
import { companyDesignationApi, designationBulkApi } from './utils/companyDesignationApi';
import CompanyDesignationFilters from './components/CompanyDesignationFilters';
import { useCompanyDesignationTableConfig } from './hooks/useCompanyDesignationTableConfig';
import CreateCompanyDesignationModal from './modals/CreateCompanyDesignationModal';
import BulkCreateDesignationModal from './modals/BulkCreateDesignationModal';
import BulkUploadModal from '@/components/bulk/BulkUploadModal';
import BulkJobHistoryModal from '@/components/bulk/BulkJobHistoryModal';
import AssignEmployeeModal from './modals/AssignEmployeeModal';
import BulkAssignEmployeesModal from '@/components/modals/BulkAssignEmployeesModal';

const FEATURE_NAME = 'designation';

export default function CompanyDesignationManagementPage() {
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
        companyDesignationApi.getUtils({ static: 'true' }).then((r) => r.companies || [])
    );

    // 3. Dynamic Utils Metadata (Departments for selected Company)
    const [utilsLoading, setUtilsLoading] = useState(false);
    const [departmentOptions, setDepartmentOptions] = useState([]);

    const loadUtils = useCallback(async (selectedCompanyId) => {
        if (!selectedCompanyId) {
            setDepartmentOptions([]);
            return;
        }

        setUtilsLoading(true);
        try {
            const res = await companyDesignationApi.getUtils({
                company_id: selectedCompanyId,
                department: 'true',
            }).catch(() => ({}));

            const depts = (res?.departments?.results || res?.departments || []).map((d) => ({
                value: String(d.id),
                label: d.department_code ? `${d.name} (${d.department_code})` : d.name,
            }));

            setDepartmentOptions(depts);
        } catch (err) {
            console.error('[CompanyDesignationPage] Failed to fetch utils:', err);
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
    const urlDepartmentId = searchParams.get('department_id') || '';
    const urlIsManagement = searchParams.get('is_management') || '';
    const urlIsExecutive = searchParams.get('is_executive') || '';

    const [searchText, setSearchText] = useState(urlSearch);

    useEffect(() => {
        setSearchText(urlSearch);
    }, [urlSearch]);

    useDebounceSearchSync(searchText, patchUrl);

    const activeFilters = useMemo(() => {
        const filters = {};
        if (urlSearch) filters.search = urlSearch;
        if (urlDepartmentId) filters.department_id = urlDepartmentId;
        if (urlIsManagement !== '') filters.is_management = urlIsManagement;
        if (urlIsExecutive !== '') filters.is_executive = urlIsExecutive;
        return filters;
    }, [urlSearch, urlDepartmentId, urlIsManagement, urlIsExecutive]);

    // 5. Paginated List Fetching
    const {
        dataList: designations,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList: fetchDesignations,
    } = useFetchList(companyDesignationApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: Boolean(company) && !initLoading,
        errorMessage: 'Failed to fetch company designations.',
    });

    // 6. Modals & Actions Setup
    const createModal = useModal();
    const bulkCreateModal = useModal();
    const bulkUploadModal = useModal();
    const bulkHistoryModal = useModal();
    const assignModal = useModal();
    const bulkAssignModal = useModal();
    const [selectedDesignationForAction, setSelectedDesignationForAction] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const handleCreateDesignation = async (payload) => {
        setSubmitting(true);
        try {
            const res = await companyDesignationApi.create(payload);
            showToast('Company designation created successfully.', 'success');
            createModal.hide();
            if (res && res.id) {
                router.push(`/business-company/designation/${res.id}`);
            } else {
                fetchDesignations(company, pageNo, pageSize, activeFilters);
            }
        } catch (err) {
            showToast(err.message || 'Failed to create company designation.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleBulkCreateDesignations = async (payload) => {
        setSubmitting(true);
        try {
            const res = await companyDesignationApi.bulkCreate(payload);
            const count = Array.isArray(res) ? res.length : (res?.created_designations?.length || res?.summary?.successfully_created || 'Multiple');
            showToast(`${count} designation(s) created successfully.`, 'success');
            bulkCreateModal.hide();
            fetchDesignations(company, pageNo, pageSize, activeFilters);
        } catch (err) {
            showToast(err.message || 'Failed to bulk create designations.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleAssignEmployee = async (payload) => {
        setSubmitting(true);
        try {
            const res = await companyDesignationApi.assignEmployee(payload);
            showToast(res?.message || 'Employee assigned to designation successfully.', 'success');
            assignModal.hide();
            setSelectedDesignationForAction(null);
            const targetId = payload?.designation_id || res?.data?.designation || res?.designation_id;
            if (targetId) {
                const companyQuery = company ? `?company=${company}` : '';
                router.push(`/business-company/designation/${targetId}${companyQuery}`);
            } else {
                fetchDesignations(company, pageNo, pageSize, activeFilters);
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
            const res = await companyDesignationApi.bulkAssignEmployees(payload);
            showToast(res?.message || 'Employees assigned to designation successfully.', 'success');
            bulkAssignModal.hide();
            setSelectedDesignationForAction(null);
            const targetId = payload?.designation_id || res?.data?.designation || res?.designation_id;
            if (targetId) {
                const companyQuery = company ? `?company=${company}` : '';
                router.push(`/business-company/designation/${targetId}${companyQuery}`);
            } else {
                fetchDesignations(company, pageNo, pageSize, activeFilters);
            }
        } catch (err) {
            showToast(err.message || 'Failed to bulk assign employees.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // 7. Record Actions Orchestration
    const recordActions = useRecordActions({
        modelName: 'Company Designation',
        basePath: '/business-company/designation',
        selectedCompany: company,
        deleteApiFn: companyDesignationApi.delete,
        historyApiFn: companyDesignationApi.getHistory,
        modelHistoryApiFn: companyDesignationApi.getModelHistory,
        recordLabel: (row) => row?.title || 'Company Designation',
        onDeleteSuccess: () => {
            fetchDesignations(company, pageNo, pageSize, activeFilters);
        },
    });

    // 8. Table Configuration
    const { columns, actions } = useCompanyDesignationTableConfig({
        can,
        onView: recordActions.handleView,
        onHistory: recordActions.recordHistoryModal.show,
    });

    const handleFilterChange = (key, value) => {
        patchUrl({ [key]: value || undefined, page: '1' });
    };

    const handleResetFilters = () => {
        patchUrl({
            department_id: undefined,
            is_management: undefined,
            is_executive: undefined,
            page: '1',
        });
    };

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || initLoading}
                subName="Business & Company"
                title="Company Designation Management"
            >
                <PageTitle title="Company Designation Management" />

                <Row>
                    <Col xl={12}>
                        <CompanyDesignationFilters
                            companyOptions={companies}
                            company={company}
                            onCompanyChange={handleCompanyChange}
                            filters={activeFilters}
                            onFilterChange={handleFilterChange}
                            onResetFilters={handleResetFilters}
                            departmentOptions={departmentOptions}
                            canCreate={can.create}
                            onCreateClick={createModal.show}
                            onBulkCreateClick={bulkCreateModal.show}
                            can={can}
                            onBulkUpload={bulkUploadModal.show}
                            onBulkHistory={bulkHistoryModal.show}
                            canAssign={can.assign}
                            onBulkAssignClick={() => {
                                setSelectedDesignationForAction(null);
                                bulkAssignModal.show();
                            }}
                            canAuditViewModel={can.auditViewModel}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                            utilsLoading={utilsLoading || initLoading}
                        />

                        <SmartTableSection
                            guideId="designation.list"
                            title="Company Designations"
                            titleIcon="solar:user-id-bold-duotone"
                            data={designations}
                            columns={columns}
                            actions={actions}
                            can={can}
                            searchPlaceholder="Search by designation title, code, description..."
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
                            emptyText="No company designations found."
                        />
                    </Col>
                </Row>

                {/* Single Create Modal */}
                <CreateCompanyDesignationModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreateDesignation}
                    companies={companies}
                    preselectedCompany={company}
                    submitting={submitting}
                />

                {/* Bulk Create (Manual Batch Form) */}
                <BulkCreateDesignationModal
                    guideId="designation.bulk-create"
                    show={bulkCreateModal.open}
                    onHide={bulkCreateModal.hide}
                    onSubmit={handleBulkCreateDesignations}
                    companies={companies}
                    preselectedCompany={company}
                    submitting={submitting}
                />

                {/* Global Bulk Upload Modal (Excel / CSV / JSON) */}
                <BulkUploadModal
                    show={bulkUploadModal.open}
                    onHide={bulkUploadModal.hide}
                    api={designationBulkApi}
                    company={company}
                    can={can}
                    title="Bulk Upload Designations"
                    onCompleted={() => fetchDesignations(company, pageNo, pageSize, activeFilters)}
                />

                {/* Bulk Upload History Modal */}
                <BulkJobHistoryModal
                    show={bulkHistoryModal.open}
                    onHide={bulkHistoryModal.hide}
                    api={designationBulkApi}
                    company={company}
                    title="Designation Bulk Upload History"
                />

                {/* Single Assign Employee Modal */}
                <AssignEmployeeModal
                    guideId="designation.assign"
                    show={assignModal.open}
                    onHide={() => {
                        assignModal.hide();
                        setSelectedDesignationForAction(null);
                    }}
                    onSubmit={handleAssignEmployee}
                    targetDesignation={selectedDesignationForAction}
                    designations={designations}
                    companies={companies}
                    preselectedCompany={company}
                    submitting={submitting}
                />

                {/* Bulk Assign Employees Modal */}
                <BulkAssignEmployeesModal
                    guideId="designation.bulk-assign"
                    show={bulkAssignModal.open}
                    onHide={() => {
                        bulkAssignModal.hide();
                        setSelectedDesignationForAction(null);
                    }}
                    onSubmit={handleBulkAssignEmployees}
                    targetType="designation"
                    targetEntity={selectedDesignationForAction}
                    targetOptions={designations}
                    fetchUtils={companyDesignationApi.getUtils}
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