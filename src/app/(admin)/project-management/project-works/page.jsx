'use client';

import { useMemo, useState, useCallback } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useRouter } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';
import { useModal } from '@/hooks/useModalView';
import useFetchList from '@/hooks/useFetchList';
import useModulePermissions from '@/hooks/useModulePermissions';
import { usePagePermissions } from '@/hooks/usePermissions';
import useCompanyFilter from '@/hooks/useCompanyFilter';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import { showToast } from '@/utils/toast';

// Module-Specific API, Components, and Table Config
import { projectWorkApi, projectWorkBulkApi } from './utils/projectWorkApi';
import { boqApi } from '../boq-management/utils/boqApi';
import { openPdfPreview } from '@/utils/openPdfPreview';
import CreateWorkModal from './modals/CreateWorkModal';
import EditWorkModal from './modals/EditWorkModal';
import ProjectWorksFilters from './components/ProjectWorksFilters';
import SmartTableSection from '@/components/table/SmartTableSection';
import { useProjectWorksTableConfig } from './hooks/useProjectWorksTableConfig';
import BulkUploadModal from '@/components/bulk/BulkUploadModal';
import BulkJobHistoryModal from '@/components/bulk/BulkJobHistoryModal';

const ProjectWorksPage = () => {
    const router = useRouter();

    const FEATURE_NAME = 'project-works';
    const { loading: permissionsLoading, can: worksCan } = useModulePermissions(FEATURE_NAME, [
        'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'export',
        'bulk-upload-excel', 'bulk-upload-csv', 'bulk-upload-json',
    ]);
    const { permissions: boqItemsPerm } = usePagePermissions('boq-items', ['view']);
    const { permissions: boqMgmtPerm } = usePagePermissions('boq-management', ['create']);

    const can = useMemo(() => ({
        ...worksCan,
        viewBoqItems: boqItemsPerm.view || false,
        createBoq: boqMgmtPerm.create || false,
    }), [worksCan, boqItemsPerm, boqMgmtPerm]);

    const [statusOptions, setStatusOptions] = useState([]);

    // ── 1. Fetch companies list & manage active company selection context ──────
    const {
        companies,
        companyId: company,
        loading: initLoading,
        handleCompanyChange,
    } = useCompanyFilter(() =>
        projectWorkApi.getUtils({ static: 'true' }).then((r) => {
            if (r?.project_work_status) {
                const mapped = Object.entries(r.project_work_status).map(([value, label]) => ({
                    value,
                    label,
                }));
                setStatusOptions(mapped);
            }
            return r?.companies || [];
        })
    );

    // ── 2. Cascading Dropdown Schema ──────────────────────────────────────────────
    const dropdownFields = useMemo(() => ({
        project: {
            dependsOn: 'company',
            apiKey: 'project',
            queryParamKey: 'project',
            responseKey: 'projects',
            searchParam: 'project_search',
            pageParam: 'project_page',
            label: 'Project',
            valueKey: 'project_code',
            labelKey: (p) => (p.project_name ? `${p.project_name} (${p.project_code})` : p.project_code || ''),
        },
        parent_work: {
            dependsOn: 'project',
            apiKey: 'project_work',
            queryParamKey: 'parent_work',
            responseKey: 'project_works',
            searchParam: 'project_works_search',
            pageParam: 'project_works_page',
            label: 'Parent Work',
            valueKey: 'project_work_id',
            labelKey: (w) => (w.project_work_name ? `${w.project_work_name} (${w.project_work_id})` : w.project_work_id || ''),
        },
        status: {
            queryParamKey: 'status',
            label: 'Status',
            options: statusOptions,
            placeholder: 'All statuses',
        },
    }), [statusOptions]);

    // ── 3. Setup cascading dropdown filters & standard URL sync ────────────────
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
        projectWorkApi.getUtils,
        {
            company: {
                value: company,
                queryParamKey: 'company_id',
            },
            project: dropdownFields.project,
            parent_work: dropdownFields.parent_work,
            status: dropdownFields.status,
        },
        {
            defaultPageSize: 10,
        }
    );

    // ── 4. Fetch Paginated List ────────────────────────────────────────────────
    const {
        dataList: works,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList: fetchWorks,
    } = useFetchList(projectWorkApi.getAll, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: {
            projectCode: activeFilters.project || undefined,
            parentWork: activeFilters.parent_work || undefined,
            status: activeFilters.status || undefined,
            search: activeFilters.search || undefined,
        },
        passAsObject: true,
        autoFetch: !initLoading,
        errorMessage: 'Failed to fetch project works.',
        mapData: (data) =>
            (data?.results || []).map((item) => ({
                ...item,
                id: item.project_work_id, // Map project_work_id to id for row actions compatibility
            })),
    });

    // Modals setup
    const createModal = useModal();
    const editModal = useModal();
    const bulkUploadModal = useModal();
    const bulkHistoryModal = useModal();
    const [selectedRecord, setSelectedRecord] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [creatingBoqRowId, setCreatingBoqRowId] = useState(null);

    // Row actions setup
    const recordActions = useRecordActions({
        modelName: 'Project Work',
        basePath: '/project-management/project-works',
        selectedCompany: company,
        deleteApiFn: projectWorkApi.delete,
        historyApiFn: projectWorkApi.getHistory,
        modelHistoryApiFn: projectWorkApi.getHistory,
        recordLabel: (row) => row?.project_work_name || 'Project Work',
        onDeleteSuccess: () => {
            fetchWorks(company, pageNo, pageSize, activeFilters);
        },
    });

    const openCreateModal = () => {
        setSelectedRecord(null);
        createModal.show();
    };

    const openEditModal = (row) => {
        setSelectedRecord(row);
        editModal.show();
    };

    const handleCreateWork = async (payload) => {
        setSubmitting(true);
        try {
            await projectWorkApi.create(payload);
            showToast('Work created successfully.', 'success');
            createModal.hide();
            fetchWorks(company, pageNo, pageSize, activeFilters);
        } catch (err) {
            showToast(err.message || 'Failed to create work.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleUpdateWork = async (payload) => {
        if (!selectedRecord?.project_work_id) return;
        setSubmitting(true);
        try {
            await projectWorkApi.update(selectedRecord.project_work_id, payload);
            showToast('Work updated successfully.', 'success');
            editModal.hide();
            fetchWorks(company, pageNo, pageSize, activeFilters);
        } catch (err) {
            showToast(err.message || 'Failed to update work.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // BOQ Handlers
    const handleAutoCreateBoq = useCallback(async (row) => {
        if (creatingBoqRowId) return;
        setCreatingBoqRowId(row.project_work_id);
        try {
            const created = await boqApi.create({
                project: row.project_code,
                project_work: row.project_work_id,
                title: row.project_work_name,
            });
            showToast('BOQ Header created successfully.', 'success');
            router.push(`/project-management/boq-management/boq-items/${created.id}?company_id=${company}`);
        } catch (err) {
            showToast(err.message || 'Failed to create BOQ Header.', 'danger');
        } finally {
            setCreatingBoqRowId(null);
        }
    }, [company, router, creatingBoqRowId]);

    const handleRowClick = useCallback((row) => {
        if (row.boq_header_pk != null) {
            router.push(`/project-management/boq-management/boq-items/${row.boq_header_pk}?company_id=${company}`);
        } else if (can.createBoq) {
            handleAutoCreateBoq(row);
        }
    }, [company, router, can.createBoq, handleAutoCreateBoq]);

    const handleDownloadBoq = useCallback((row) => {
        if (row.boq_header_pk == null) return;
        openPdfPreview({
            path: '/api/project-management/reports/boq-receipt/pdf/',
            query: { boq_header_id: row.boq_header_pk },
        });
    }, []);

    const optionMaps = useMemo(() => ({
        status: statusOptions.reduce((acc, opt) => {
            acc[opt.value] = opt.label;
            return acc;
        }, {}),
    }), [statusOptions]);

    // Table columns & actions hook
    const { columns, actions } = useProjectWorksTableConfig({
        can,
        onEdit: openEditModal,
        onViewBoq: handleRowClick,
        onCreateBoq: handleAutoCreateBoq,
        onDownloadBoq: handleDownloadBoq,
        onDelete: recordActions.deleteConfirmModal.show,
        onHistory: recordActions.recordHistoryModal.show,
        optionMaps,
    });

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || initLoading}
                subName="Project Management"
                title="Project Works"
            >
                <PageTitle title="Project Works" />

                <Row>
                    <Col xl={12}>
                        <ProjectWorksFilters
                            companyOptions={companies}
                            company={company}
                            onCompanyChange={handleCompanyChange}
                            fields={fields}
                            onFilterChange={handleFilterChange}
                            onResetFilters={handleClearFilters}
                            activeFilterCount={activeFilterCount}
                            appliedFilters={appliedFilters}
                            canCreate={can.create}
                            onCreateClick={openCreateModal}
                            canAuditViewModel={can.auditViewModel}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                            utilsLoading={initLoading}
                            can={can}
                            onBulkUpload={bulkUploadModal.show}
                            onBulkHistory={bulkHistoryModal.show}
                            canExport={can.export}
                            exportFilters={{
                                project_code: activeFilters.project || undefined,
                                parent_work: activeFilters.parent_work || undefined,
                                status: activeFilters.status || undefined,
                                search: activeFilters.search || undefined,
                            }}
                        />

                        <SmartTableSection
                            data={works}
                            columns={columns}
                            actions={actions}
                            pagination={pagination}
                            tableLoading={tableLoading}
                            activeFilterCount={activeFilterCount}
                            pageSize={pageSize}
                            onPageSizeChange={(size) => patchUrl({
                                page_size: String(size),
                                page: '1',
                            })}
                            onPageChange={(p) => patchUrl({ page: String(p) })}
                            company={company}
                            onRowClick={handleRowClick}
                            searchPlaceholder="Search by Project Work name, Project Code..."
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            onClearSearch={() => {
                                setSearchText('');
                                patchUrl({
                                    search: '',
                                    page: '1',
                                });
                            }}
                            emptyText="No project works found."
                            selectCompanyText="Select a company to load project works."
                        />
                    </Col>
                </Row>

                <CreateWorkModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreateWork}
                    companies={companies}
                    preselectedCompany={company}
                    submitting={submitting}
                />

                <EditWorkModal
                    show={editModal.open}
                    onHide={editModal.hide}
                    onSubmit={handleUpdateWork}
                    work={selectedRecord}
                    statusOptions={statusOptions}
                    submitting={submitting}
                />

                <BulkUploadModal
                    show={bulkUploadModal.open}
                    onHide={bulkUploadModal.hide}
                    api={projectWorkBulkApi}
                    company={company}
                    title="Bulk Upload Project Works"
                    onCompleted={() => fetchWorks(company, pageNo, pageSize, activeFilters)}
                />

                <BulkJobHistoryModal
                    show={bulkHistoryModal.open}
                    onHide={bulkHistoryModal.hide}
                    api={projectWorkBulkApi}
                    company={company}
                    title="Project Work Bulk Upload History"
                />

                {/* Global Action Modals (Delete / History / Model History) */}
                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

export default ProjectWorksPage;
