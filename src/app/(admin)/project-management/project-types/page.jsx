'use client';

import { useState } from 'react';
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

// Module-Specific API, Components, and Table Config
import { projectTypeApi, projectTypeBulkApi } from './utils/projectTypeApi';
import ProjectTypeFilters from './components/ProjectTypeFilters';
import { useProjectTypeTableConfig } from './hooks/useProjectTypeTableConfig';
import CreateProjectTypeModal from './modals/CreateProjectTypeModal';
import { showToast } from '@/utils/toast';
import BulkUploadModal from '@/components/bulk/BulkUploadModal';
import BulkJobHistoryModal from '@/components/bulk/BulkJobHistoryModal';

export default function ProjectTypesPage() {
    const FEATURE_NAME = 'project-types';
    const router = useRouter();
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'export',
        'bulk-upload-excel', 'bulk-upload-csv', 'bulk-upload-json',
    ]);
    const searchParams = useSearchParams();
    const patchUrl = useUrlFilter();

    // 1. Global Company Context
    const {
        companies,
        companyId: company,
        loading: initLoading,
        handleCompanyChange,
    } = useCompanyFilter(() => projectTypeApi.getUtils({ static: 'true' }).then((r) => r?.companies || []));

    // 2. URL Search & Pagination Parameters
    const pageNo = Number(searchParams.get('page')) || 1;
    const pageSize = Number(searchParams.get('page_size')) || 10;
    const urlSearch = searchParams.get('search') || '';
    const [searchText, setSearchText] = useState(urlSearch);

    useDebounceSearchSync(searchText, patchUrl);

    // 3. Paginated List Fetching
    const {
        dataList: projectTypes,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList: fetchProjectTypes,
    } = useFetchList(projectTypeApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: { search: urlSearch },
        passAsObject: true,
        autoFetch: !initLoading,
    });

    // 4. Modal & Action Setup
    const createModal = useModal();
    const bulkUploadModal = useModal();
    const bulkHistoryModal = useModal();
    const [submitting, setSubmitting] = useState(false);

    const handleSaveProjectType = async (data) => {
        setSubmitting(true);
        try {
            const res = await projectTypeApi.create(data);
            showToast('Project type created successfully.', 'success');
            createModal.hide();
            if (res && res.id) {
                router.push(`/project-management/project-types/${res.id}`);
            } else {
                fetchProjectTypes(company, pageNo, pageSize, { search: urlSearch });
            }
        } catch (err) {
            showToast(err.message || 'Failed to create project type.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // 5. Record Actions
    const recordActions = useRecordActions({
        modelName: 'Project Type',
        basePath: '/project-management/project-types',
        selectedCompany: company,
        deleteApiFn: projectTypeApi.delete,
        historyApiFn: projectTypeApi.getHistory,
        modelHistoryApiFn: projectTypeApi.getHistory,
        recordLabel: (row) => row?.type_name || 'Project Type',
        onDeleteSuccess: () => {
            fetchProjectTypes(company, pageNo, pageSize, { search: urlSearch });
        },
    });

    const handleProjectsClick = (row) => {
        const companyId = row?.company?.id || row?.company || company;
        const projectTypeId = row?.id;
        router.push(`/project-management/project?company_id=${companyId}&project_type=${projectTypeId}`);
    };

    // 6. Table Config
    const { columns, actions } = useProjectTypeTableConfig({
        can,
        onView: recordActions.handleView,
        onDelete: recordActions.deleteConfirmModal.show,
        onHistory: recordActions.recordHistoryModal.show,
        onProjectsClick: handleProjectsClick,
    });

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || initLoading}
                subName="Project Management"
                title="Project Types"
            >
                <PageTitle title="Project Types" />

                <Row>
                    <Col xl={12}>
                        <ProjectTypeFilters
                            companyOptions={companies}
                            company={company}
                            onCompanyChange={handleCompanyChange}
                            canCreate={can.create}
                            canAuditViewModel={can.auditViewModel}
                            onCreateProjectType={createModal.show}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                            utilsLoading={initLoading}
                            can={can}
                            onBulkUpload={bulkUploadModal.show}
                            onBulkHistory={bulkHistoryModal.show}
                            canExport={can.export}
                            exportFilters={{ search: urlSearch || undefined }}
                        />

                        <SmartTableSection
                            data={projectTypes}
                            columns={columns}
                            actions={actions}
                            searchPlaceholder="search by type name..."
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
                            emptyText="No project types found."
                            selectCompanyText="Select a company to load project types."
                        />
                    </Col>
                </Row>

                <CreateProjectTypeModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleSaveProjectType}
                    companies={companies}
                    preselectedCompany={company}
                    submitting={submitting}
                />

                <BulkUploadModal
                    show={bulkUploadModal.open}
                    onHide={bulkUploadModal.hide}
                    api={projectTypeBulkApi}
                    company={company}
                    title="Bulk Upload Project Types"
                    onCompleted={() => fetchProjectTypes(company, pageNo, pageSize, { search: urlSearch })}
                />

                <BulkJobHistoryModal
                    show={bulkHistoryModal.open}
                    onHide={bulkHistoryModal.hide}
                    api={projectTypeBulkApi}
                    company={company}
                    title="Project Type Bulk Upload History"
                />

                {/* Global Action Modals (Delete / History / Model History) */}
                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
}