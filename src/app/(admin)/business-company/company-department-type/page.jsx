'use client';

import { useMemo, useState, useEffect } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useSearchParams } from 'next/navigation';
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
import { companyDepartmentTypeApi } from './utils/companyDepartmentTypeApi';
import CompanyDepartmentTypeFilters from './components/CompanyDepartmentTypeFilters';
import { useCompanyDepartmentTypeTableConfig } from './hooks/useCompanyDepartmentTypeTableConfig';
import CreateCompanyDepartmentTypeModal from './modals/CreateCompanyDepartmentTypeModal';
import EditCompanyDepartmentTypeModal from './modals/EditCompanyDepartmentTypeModal';

const FEATURE_NAME = 'company-department-type';

export default function CompanyDepartmentTypeManagementPage() {
    const searchParams = useSearchParams();
    const patchUrl = useUrlFilter();

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'
    ]);

    // 2. Global Company Filter
    const {
        companies,
        companyId: company,
        loading: initLoading,
        handleCompanyChange,
    } = useCompanyFilter(() =>
        companyDepartmentTypeApi.getUtils({ static: 'true' }).then((r) => r.companies || [])
    );

    // 3. URL Search & Pagination Parameters
    const pageNo = Number(searchParams.get('page')) || 1;
    const pageSize = Number(searchParams.get('page_size')) || 20;
    const urlSearch = searchParams.get('search') || '';

    const [searchText, setSearchText] = useState(urlSearch);

    useEffect(() => {
        setSearchText(urlSearch);
    }, [urlSearch]);

    useDebounceSearchSync(searchText, patchUrl);

    const activeFilters = useMemo(() => {
        const filters = {};
        if (urlSearch) filters.search = urlSearch;
        return filters;
    }, [urlSearch]);

    // 4. Paginated List Fetching
    const {
        dataList: departmentTypes,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList: fetchDepartmentTypes,
    } = useFetchList(companyDepartmentTypeApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: Boolean(company) && !initLoading,
        errorMessage: 'Failed to fetch department types.',
    });

    // 5. Modals & Action Setup
    const createModal = useModal();
    const editModal = useModal();
    const [editingRecord, setEditingRecord] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const handleCreateDepartmentType = async (payload) => {
        setSubmitting(true);
        try {
            await companyDepartmentTypeApi.create(payload);
            showToast('Department type created successfully.', 'success');
            createModal.hide();
            fetchDepartmentTypes(company, pageNo, pageSize, activeFilters);
        } catch (err) {
            showToast(err.message || 'Failed to create department type.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleEditClick = (record) => {
        setEditingRecord(record);
        editModal.show();
    };

    const handleUpdateDepartmentType = async (id, payload) => {
        setSubmitting(true);
        try {
            await companyDepartmentTypeApi.update(id, payload);
            showToast('Department type updated successfully.', 'success');
            editModal.hide();
            setEditingRecord(null);
            fetchDepartmentTypes(company, pageNo, pageSize, activeFilters);
        } catch (err) {
            showToast(err.message || 'Failed to update department type.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // 6. Record Actions Orchestration (Delete Confirmation, Record History, Model History)
    const recordActions = useRecordActions({
        modelName: 'Department Type',
        basePath: '/business-company/company-department-type',
        selectedCompany: company,
        deleteApiFn: companyDepartmentTypeApi.delete,
        historyApiFn: companyDepartmentTypeApi.getHistory,
        modelHistoryApiFn: companyDepartmentTypeApi.getModelHistory,
        recordLabel: (row) => row?.department_type || 'Department Type',
        onDeleteSuccess: () => {
            fetchDepartmentTypes(company, pageNo, pageSize, activeFilters);
        },
    });

    // 7. Table Configuration (Edit, Audit History, Delete)
    const { columns, actions } = useCompanyDepartmentTypeTableConfig({
        can,
        onEdit: handleEditClick,
        onHistory: recordActions.recordHistoryModal.show,
        onDelete: recordActions.deleteConfirmModal.show,
    });

    const handleFilterChange = (key, value) => {
        patchUrl({ [key]: value || undefined, page: '1' });
    };

    const handleResetFilters = () => {
        patchUrl({ page: '1' });
    };

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || initLoading}
                subName="Business & Company"
                title="Department Type Management"
            >
                <PageTitle title="Department Type Management" />

                <Row>
                    <Col xl={12}>
                        <CompanyDepartmentTypeFilters
                            companyOptions={companies}
                            company={company}
                            onCompanyChange={handleCompanyChange}
                            filters={activeFilters}
                            onFilterChange={handleFilterChange}
                            onResetFilters={handleResetFilters}
                            canCreate={can.create}
                            onCreateClick={createModal.show}
                            canAuditViewModel={can.auditViewModel}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                            utilsLoading={initLoading}
                        />

                        <SmartTableSection
                            guideId="company-department-type.list"
                            title="Department Types"
                            titleIcon="solar:folder-with-files-bold-duotone"
                            data={departmentTypes}
                            columns={columns}
                            actions={actions}
                            can={can}
                            searchPlaceholder="Search by department type, description..."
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
                            emptyText="No department types found."
                        />
                    </Col>
                </Row>

                {/* Create Modal */}
                <CreateCompanyDepartmentTypeModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreateDepartmentType}
                    companies={companies}
                    preselectedCompany={company}
                    submitting={submitting}
                />

                {/* Edit Modal */}
                <EditCompanyDepartmentTypeModal
                    show={editModal.open}
                    onHide={() => {
                        editModal.hide();
                        setEditingRecord(null);
                    }}
                    onSubmit={handleUpdateDepartmentType}
                    record={editingRecord}
                    companies={companies}
                    submitting={submitting}
                />

                {/* Global Action Modals (Delete Confirm / Record History / Model History) */}
                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
}