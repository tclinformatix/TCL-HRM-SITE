'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Badge } from 'react-bootstrap';
import AppButton from '@/components/ui/AppButton';
import useUrlFilter from '@/hooks/useUrlFilter';
import { toPositiveInt } from '@/utils/query';
import { DEFAULT_PAGE_SIZE, EMPTY_PAGINATION } from '@/utils/pagination';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import SmartTableSection from '@/components/table/SmartTableSection';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import ModelHistoryButton from '@/components/ui/ModelHistoryButton';
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import CreateWorkModal from '../modals/CreateWorkModal';
import EditWorkModal from '../modals/EditWorkModal';
import { useModal } from '@/hooks/useModalView';
import { usePagePermissions } from '@/hooks/usePermissions';
import { projectWorkApi, projectWorkBulkApi } from '../../../project-works/utils/projectWorkApi';
import { boqApi } from '../../../boq-management/utils/boqApi';
import { useProjectWorksTableConfig } from '@/app/(admin)/project-management/project-works/hooks/useProjectWorksTableConfig';
import BulkActionsDropdown from '@/components/bulk/BulkActionsDropdown';
import BulkUploadModal from '@/components/bulk/BulkUploadModal';
import BulkJobHistoryModal from '@/components/bulk/BulkJobHistoryModal';
import ExportButtons from '@/components/ui/ExportButtons';
import { projectReportApi } from '../../../utils/projectReportApi';
import { openPdfPreview } from '@/utils/openPdfPreview';

// ─────────────────────────────────────────────────────────────────────────────
const WorksSection = ({
    uiPermissions,
    projectCode, // used in API calls and passed to WorkModal for the create payload
    projectName, // display only — shown in the disabled Project field inside WorkModal
    companyId,
    showAlert,
}) => {
    const router = useRouter();
    const searchParams = useSearchParams();

    // ── BOQ permissions ───────────────────────────────────────────────────────
    const { hasPermission: hasBoqItemsPerm } = usePagePermissions('boq-items', ['view']);
    const { hasPermission: hasBoqMgmtPerm } = usePagePermissions('boq-management', ['create']);

    // ── URL synchronized filters ──────────────────────────────────────────────
    const patchUrl = useUrlFilter();

    const urlStatus = searchParams.get('status') || '';
    const urlSearch = searchParams.get('search') || '';
    const page = toPositiveInt(searchParams.get('page'), 1);
    const pageSize = toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE);

    // ── Search State (Local mirror for debouncing) ────────────────────────────
    const [searchText, setSearchText] = useState(urlSearch);

    useEffect(() => {
        setSearchText(urlSearch);
    }, [urlSearch]);

    useEffect(() => {
        const handler = setTimeout(() => {
            if (searchText !== urlSearch) {
                patchUrl({
                    search: searchText,
                    page: '1',
                });
            }
        }, 450);
        return () => clearTimeout(handler);
    }, [searchText, patchUrl, urlSearch]);

    // ── Status options (fetched from utils API) ───────────────────────────────
    const [statusOptions, setStatusOptions] = useState([]);

    useEffect(() => {
        if (!companyId) return;
        projectWorkApi
            .getUtils({ companyId })
            .then((data) => {
                if (data.project_work_status) {
                    setStatusOptions(
                        Object.entries(data.project_work_status).map(([value, label]) => ({
                            value,
                            label,
                        }))
                    );
                }
            })
            .catch(() => {});
    }, [companyId]);

    // ── Table data ────────────────────────────────────────────────────────────
    const [works, setWorks] = useState([]);
    const [pagination, setPagination] = useState(EMPTY_PAGINATION);
    const [tableLoading, setTableLoading] = useState(false);

    const activeFilterCount = [urlStatus, urlSearch].filter(Boolean).length;
    const clearFilters = () => {
        setSearchText('');
        patchUrl({}, ['status', 'search', 'page']);
    };

    // ── Work modal state ──────────────────────────────────────────────────────
    const [selectedWork, setSelectedWork] = useState(null);
    const [modalMode, setModalMode] = useState('create'); // 'create' | 'edit'
    const [submitting, setSubmitting] = useState(false);

    // ── Delete modal state ────────────────────────────────────────────────────
    const [deleteError, setDeleteError] = useState('');
    const [deleting, setDeleting] = useState(false);

    // ── Modal instances ───────────────────────────────────────────────────────
    const workModal = useModal();
    const deleteModal = useModal();
    const historyModal = useModal(); // model-level history
    const recordHistory = useModal(); // single-record history
    const bulkUploadModal = useModal();
    const bulkHistoryModal = useModal();

    // ── BOQ auto-create state ─────────────────────────────────────────────────
    const [creatingBoqRowId, setCreatingBoqRowId] = useState(null);

    // ── Helpers: open modals cleanly ──────────────────────────────────────────
    const openCreateModal = () => {
        setSelectedWork(null);
        setModalMode('create');
        workModal.show();
    };

    const openEditModal = (work) => {
        setSelectedWork(work);
        setModalMode('edit');
        workModal.show();
    };

    const openDeleteModal = (work) => {
        setSelectedWork(work);
        setDeleteError('');
        deleteModal.show();
    };

    const openRecordHistory = (work) => {
        setSelectedWork(work);
        recordHistory.show();
    };

    const closeWorkModal = () => {
        workModal.hide();
        setSelectedWork(null);
    };

    const closeDeleteModal = () => {
        deleteModal.hide();
        setSelectedWork(null);
        setDeleteError('');
    };

    const closeRecordHistory = () => {
        recordHistory.hide();
        setSelectedWork(null);
    };

    // ── Fetch works ───────────────────────────────────────────────────────────
    const fetchWorks = useCallback(
        async (status, search, pg, size) => {
            if (!companyId) return;
            setTableLoading(true);
            try {
                const data = await projectWorkApi.getAll({
                    companyId,
                    projectCode,
                    status: status || undefined,
                    search: search || undefined,
                    page: pg,
                    pageSize: size,
                });
                setWorks(data.results || []);
                setPagination({
                    currentPage: data.current_page ?? 1,
                    totalPage: data.total_pages ?? 1,
                    previousPage: data.previous,
                    nextPage: data.next,
                    totalRecords: data.count ?? 0,
                });
            } catch (err) {
                showAlert(err.message || 'Failed to fetch works.', 'danger');
            } finally {
                setTableLoading(false);
            }
        },
        [companyId, projectCode, showAlert]
    );

    useEffect(() => {
        fetchWorks(urlStatus, urlSearch, page, pageSize);
    }, [fetchWorks, urlStatus, urlSearch, page, pageSize]);

    // ── Save (create / edit) ──────────────────────────────────────────────────
    const handleSaveWork = useCallback(
        async (payload) => {
            setSubmitting(true);
            try {
                if (modalMode === 'create') {
                    await projectWorkApi.create(payload);
                    showAlert('Work created successfully.', 'success');
                    closeWorkModal();
                    fetchWorks(urlStatus, urlSearch, page, pageSize);
                } else {
                    await projectWorkApi.update(selectedWork.project_work_id, payload);
                    showAlert('Work updated successfully.', 'success');
                    closeWorkModal();
                    fetchWorks(urlStatus, urlSearch, page, pageSize);
                }
            } catch (err) {
                showAlert(err.message || 'Failed to save work.', 'danger');
            } finally {
                setSubmitting(false);
            }
        },
        [modalMode, selectedWork, urlStatus, urlSearch, page, pageSize, fetchWorks, showAlert]
    );

    // ── Delete ────────────────────────────────────────────────────────────────
    const handleDeleteConfirm = useCallback(async () => {
        setDeleting(true);
        setDeleteError('');
        try {
            await projectWorkApi.delete(selectedWork.project_work_id);
            showAlert('Work deleted successfully.', 'success');
            closeDeleteModal();
            fetchWorks(urlStatus, urlSearch, page, pageSize);
        } catch (err) {
            setDeleteError(err.message || 'Failed to delete work.');
        } finally {
            setDeleting(false);
        }
    }, [selectedWork, urlStatus, urlSearch, page, pageSize, fetchWorks, showAlert]);

    // ── Auto-create BOQ Header from this page ────────────────────────────────
    const handleAutoCreateBoq = useCallback(
        async (row) => {
            if (creatingBoqRowId) return;
            setCreatingBoqRowId(row.project_work_id);
            try {
                const created = await boqApi.create({
                    project: row.project_code,
                    project_work: row.project_work_id,
                    title: row.project_work_name,
                });
                showAlert('BOQ Header created successfully.', 'success');
                router.push(
                    `/project-management/boq-management/boq-items/${created.id}?company_id=${companyId}`
                );
            } catch (err) {
                showAlert(err.message || 'Failed to create BOQ Header.', 'danger');
            } finally {
                setCreatingBoqRowId(null);
            }
        },
        [companyId, router, showAlert, creatingBoqRowId]
    );

    // ── Row click handler (navigate or auto-create BOQ) ───────────────────────
    const handleRowClick = useCallback(
        (row) => {
            if (row.boq_header_pk != null) {
                router.push(
                    `/project-management/boq-management/boq-items/${row.boq_header_pk}?company_id=${companyId}`
                );
            } else if (hasBoqMgmtPerm('create')) {
                handleAutoCreateBoq(row);
            }
        },
        [companyId, router, hasBoqMgmtPerm, handleAutoCreateBoq]
    );

    // ── Download a work's BOQ receipt directly, without navigating away ───────
    const handleDownloadBoq = useCallback((row) => {
        if (row.boq_header_pk == null) return;
        openPdfPreview({
            path: '/api/project-management/reports/boq-receipt/pdf/',
            query: { boq_header_id: row.boq_header_pk },
        });
    }, []);

    // ── Table columns & actions (reused from project-works module) ────────────
    const can = useMemo(
        () => ({
            update: uiPermissions.canUpdate,
            delete: uiPermissions.canDelete,
            auditView: uiPermissions.canAuditView,
            viewBoqItems: hasBoqItemsPerm('view'),
            createBoq: hasBoqMgmtPerm('create'),
        }),
        [uiPermissions, hasBoqItemsPerm, hasBoqMgmtPerm]
    );

    const { columns: rawColumns, actions } = useProjectWorksTableConfig({
        can,
        onEdit: openEditModal,
        onViewBoq: handleRowClick,
        onCreateBoq: handleAutoCreateBoq,
        onDownloadBoq: handleDownloadBoq,
        onDelete: openDeleteModal,
        onHistory: openRecordHistory,
    });

    // Remove redundant 'Project' column since we're already on the project details page
    const columns = useMemo(() => rawColumns.filter((col) => col.key !== 'project_name'), [rawColumns]);

    const headerActions = useMemo(
        () => (
            <>
                {uiPermissions.canCreate && (
                    <AppButton variant="primary" size="sm" onClick={openCreateModal}>
                        <IconifyIcon icon="solar:add-circle-broken" /> Add Work
                    </AppButton>
                )}
                <BulkActionsDropdown
                    can={uiPermissions}
                    onUpload={bulkUploadModal.show}
                    onHistory={bulkHistoryModal.show}
                    disabled={!companyId}
                />
                <ExportButtons
                    slug="project-works"
                    companyId={companyId}
                    reportApi={projectReportApi}
                    filters={{ project_code: projectCode }}
                    canExport={uiPermissions.canExport}
                    disabled={!companyId}
                />
                <ModelHistoryButton show={uiPermissions.canAuditViewModel} onClick={historyModal.show} />
            </>
        ),
        [uiPermissions, companyId, projectCode, openCreateModal, bulkUploadModal.show, bulkHistoryModal.show, historyModal.show]
    );

    const searchActions = useMemo(
        () => (
            <div className="d-flex align-items-center gap-2">
                <div style={{ minWidth: 160 }}>
                    <UniversalSearchableDropdown
                        options={statusOptions}
                        value={urlStatus}
                        onChange={(e) =>
                            patchUrl({
                                status: e.target.value || '',
                                page: '1',
                            })
                        }
                        placeholder="All statuses"
                        showIcon={false}
                        searchable={false}
                        isClearable={false}
                    />
                </div>
                {activeFilterCount > 0 && (
                    <AppButton variant="outline-secondary" size="sm" onClick={clearFilters}>
                        <IconifyIcon icon="solar:close-circle-broken" />
                        Clear
                        <Badge bg="primary" pill className="ms-1">
                            {activeFilterCount}
                        </Badge>
                    </AppButton>
                )}
            </div>
        ),
        [statusOptions, urlStatus, activeFilterCount, clearFilters, patchUrl]
    );

    // ─────────────────────────────────────────────────────────────────────────
    return (
        <>
            <SmartTableSection
                title="Works"
                titleIcon="solar:clipboard-list-broken"
                data={works}
                columns={columns}
                actions={actions}
                pagination={pagination}
                tableLoading={tableLoading}
                pageSize={pageSize}
                onPageSizeChange={(size) =>
                    patchUrl({
                        page_size: String(size),
                        page: '1',
                    })
                }
                onPageChange={(pg) => patchUrl({ page: String(pg) })}
                company={companyId}
                onRowClick={handleRowClick}
                searchText={searchText}
                onSearchChange={setSearchText}
                searchPlaceholder="Search by Project Work name..."
                searchActions={searchActions}
                emptyText={
                    activeFilterCount
                        ? 'No works match the selected filters.'
                        : 'No works have been added to this project yet.'
                }
                headerActions={headerActions}
                showSerial={true}
            />

            <CreateWorkModal
                show={workModal.open && modalMode === 'create'}
                projectCode={projectCode}
                projectName={projectName}
                companyId={companyId}
                onHide={closeWorkModal}
                onSubmit={handleSaveWork}
                submitting={submitting}
            />

            <EditWorkModal
                show={workModal.open && modalMode === 'edit'}
                work={selectedWork}
                projectCode={projectCode}
                projectName={projectName}
                companyId={companyId}
                onHide={closeWorkModal}
                onSubmit={handleSaveWork}
                submitting={submitting}
            />

            <DeleteConfirmModal
                show={deleteModal.open}
                onHide={closeDeleteModal}
                onConfirm={handleDeleteConfirm}
                title="Delete Work"
                message="Are you sure you want to delete this work item?"
                itemName={selectedWork?.project_work_name}
                submitting={deleting}
                error={deleteError}
            />

            <HistoryViewModal
                show={historyModal.open}
                fetchData={projectWorkApi.getHistory}
                onHide={historyModal.hide}
            />

            <RecordHistoryModal
                show={recordHistory.open}
                fetchData={() => projectWorkApi.getHistory(selectedWork?.project_work_id)}
                onHide={closeRecordHistory}
                modelName="Project Work"
            />

            <BulkUploadModal
                show={bulkUploadModal.open}
                onHide={bulkUploadModal.hide}
                api={projectWorkBulkApi}
                company={companyId}
                title="Bulk Upload Works"
                templateParams={{ project_code: projectCode }}
                onCompleted={() => fetchWorks(urlStatus, urlSearch, page, pageSize)}
            />

            <BulkJobHistoryModal
                show={bulkHistoryModal.open}
                onHide={bulkHistoryModal.hide}
                api={projectWorkBulkApi}
                company={companyId}
                title="Project Work Bulk Upload History"
            />
        </>
    );
};

export default WorksSection;