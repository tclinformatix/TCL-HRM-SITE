'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Badge } from 'react-bootstrap';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ActionConfirmModal,
  AppButton,
  BulkActionsDropdown,
  BulkJobHistoryModal,
  BulkUploadModal,
  GlobalDropdown,
  IconifyIcon,
  SmartTableSection,
  applyServerErrors,
  showToast,
  useFeaturePermissions,
  useModal,
  useUrlFilter,
} from '@/core';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import ModelHistoryButton from '@/components/ui/ModelHistoryButton';
import ExportButtons from '@/components/ui/ExportButtons';
import { openPdfPreview } from '@/utils/openPdfPreview';
import { toPositiveInt } from '@/utils/query';
import { DEFAULT_PAGE_SIZE, EMPTY_PAGINATION } from '@/utils/pagination';
import { projectReportApi } from '../../../utils/projectReportApi';
import { boqApi } from '../../../boq-management/utils/boqApi';
import { projectWorkApi, projectWorkBulkApi } from '../../../project-works/utils/projectWorkApi';
import { PROJECT_WORKS_CONFIG } from '../../../project-works/config/module.config';
import { useProjectWorksTableConfig } from '../../../project-works/hooks/useProjectWorksTableConfig';
import ProjectWorkModal from '../../../project-works/modals/ProjectWorkModal';

export default function WorksSection({
  projectCode,
  projectName,
  companyId,
  refreshTrigger = 0,
  onWorksMutated,
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();
  const queryClient = useQueryClient();

  const { can: worksCan } = useFeaturePermissions(PROJECT_WORKS_CONFIG);
  const { can: boqItemsCan } = useFeaturePermissions('boq-items', ['view']);
  const { can: boqMgmtCan } = useFeaturePermissions('boq-management', ['create']);

  const urlStatus = searchParams.get('status') || '';
  const urlSearch = searchParams.get('search') || '';
  const page = toPositiveInt(searchParams.get('page'), 1);
  const pageSize = toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE);

  const [searchText, setSearchText] = useState(urlSearch);
  useEffect(() => {
    setSearchText(urlSearch);
  }, [urlSearch]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchText !== urlSearch) {
        patchUrl({ search: searchText || '', page: '1' });
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [searchText, urlSearch, patchUrl]);

  const queryKey = useMemo(
    () => [
      'project-detail-works',
      companyId,
      projectCode,
      urlStatus,
      urlSearch,
      page,
      pageSize,
      refreshTrigger,
    ],
    [companyId, projectCode, urlStatus, urlSearch, page, pageSize, refreshTrigger]
  );

  const { data, isLoading } = useQuery({
    queryKey,
    queryFn: () =>
      projectWorkApi.get({
        company_id: companyId,
        project_code: projectCode,
        status: urlStatus || undefined,
        search: urlSearch || undefined,
        page,
        page_size: pageSize,
      }),
    enabled: Boolean(companyId && projectCode),
  });

  const works = useMemo(() => (Array.isArray(data) ? data : data?.results || []), [data]);

  const pagination = useMemo(() => {
    if (!data || Array.isArray(data)) return EMPTY_PAGINATION;
    return {
      currentPage: data.current_page ?? page,
      totalPage: data.total_pages ?? 1,
      previousPage: data.previous ?? null,
      nextPage: data.next ?? null,
      totalRecords: data.count ?? works.length,
    };
  }, [data, page, works.length]);

  const invalidateWorks = useCallback(async () => {
    await queryClient.invalidateQueries({
      queryKey: ['project-detail-works', companyId, projectCode],
    });
    await onWorksMutated?.();
  }, [companyId, onWorksMutated, projectCode, queryClient]);

  const activeFilterCount = [urlStatus, urlSearch].filter(Boolean).length;
  const clearFilters = useCallback(() => {
    setSearchText('');
    patchUrl({}, ['status', 'search', 'page']);
  }, [patchUrl]);

  const [selectedWork, setSelectedWork] = useState(null);
  const [modalMode, setModalMode] = useState('create');
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [creatingBoqId, setCreatingBoqId] = useState(null);

  const workModal = useModal();
  const deleteModal = useModal();
  const modelHistoryModal = useModal();
  const recordHistoryModal = useModal();
  const bulkUploadModal = useModal();
  const bulkHistoryModal = useModal();

  const openCreateModal = useCallback(() => {
    setSelectedWork(null);
    setModalMode('create');
    workModal.show();
  }, [workModal]);

  const openEditModal = useCallback(
    (work) => {
      setSelectedWork(work);
      setModalMode('edit');
      workModal.show();
    },
    [workModal]
  );

  const openDeleteModal = useCallback(
    (work) => {
      setSelectedWork(work);
      deleteModal.show();
    },
    [deleteModal]
  );

  const openRecordHistory = useCallback(
    (work) => {
      setSelectedWork(work);
      recordHistoryModal.show();
    },
    [recordHistoryModal]
  );

  const closeWorkModal = useCallback(() => {
    workModal.hide();
    setSelectedWork(null);
  }, [workModal]);

  const closeDeleteModal = useCallback(() => {
    deleteModal.hide();
    setSelectedWork(null);
  }, [deleteModal]);

  const closeRecordHistory = useCallback(() => {
    recordHistoryModal.hide();
    setSelectedWork(null);
  }, [recordHistoryModal]);

  const handleSaveWork = useCallback(
    async (payload, form) => {
      setSubmitting(true);
      try {
        if (modalMode === 'create') {
          await projectWorkApi.create({ ...payload, project: projectCode });
          showToast('Work created successfully.', 'success');
        } else if (selectedWork?.project_work_id) {
          await projectWorkApi.update(selectedWork.project_work_id, payload);
          showToast('Work updated successfully.', 'success');
        }
        closeWorkModal();
        await invalidateWorks();
      } catch (err) {
        const mapped = form?.setError ? applyServerErrors(err, form.setError) : false;
        if (!mapped) {
          showToast(err?.message || 'Failed to save work.', 'danger');
        }
      } finally {
        setSubmitting(false);
      }
    },
    [closeWorkModal, invalidateWorks, modalMode, projectCode, selectedWork]
  );

  const handleDeleteConfirm = useCallback(async () => {
    if (!selectedWork?.project_work_id) return;
    setDeleting(true);
    try {
      await projectWorkApi.delete(selectedWork.project_work_id);
      showToast('Work deleted successfully.', 'success');
      closeDeleteModal();
      await invalidateWorks();
    } catch (err) {
      showToast(err?.message || 'Failed to delete work.', 'danger');
    } finally {
      setDeleting(false);
    }
  }, [closeDeleteModal, invalidateWorks, selectedWork]);

  const handleAutoCreateBoq = useCallback(
    async (row) => {
      if (creatingBoqId || !row?.project_work_id) return;
      setCreatingBoqId(row.project_work_id);
      try {
        const created = await boqApi.create({
          project: row.project_code || projectCode,
          project_work: row.project_work_id,
          title: row.project_work_name,
        });
        showToast('BOQ Header created successfully.', 'success');
        router.push(
          `/project-management/boq-management/boq-items/${created.id}?company_id=${companyId}`
        );
      } catch (err) {
        showToast(err?.message || 'Failed to create BOQ Header.', 'danger');
      } finally {
        setCreatingBoqId(null);
      }
    },
    [companyId, creatingBoqId, projectCode, router]
  );

  const handleRowClick = useCallback(
    (row) => {
      if (row?.boq_header_pk != null) {
        router.push(
          `/project-management/boq-management/boq-items/${row.boq_header_pk}?company_id=${companyId}`
        );
      } else if (boqMgmtCan?.create) {
        handleAutoCreateBoq(row);
      }
    },
    [boqMgmtCan?.create, companyId, handleAutoCreateBoq, router]
  );

  const handleDownloadBoq = useCallback((row) => {
    if (row?.boq_header_pk == null) return;
    openPdfPreview({
      path: '/api/project-management/reports/boq-receipt/pdf/',
      query: { boq_header_id: row.boq_header_pk },
    });
  }, []);

  const { columns } = useProjectWorksTableConfig({ hideProjectColumn: true });

  const actions = useMemo(
    () => [
      {
        key: 'boq-item-view',
        label: 'BOQ Items',
        icon: 'solar:document-text-broken',
        variant: 'soft-info',
        visible: Boolean(boqItemsCan?.view),
        visibleWhen: (row) => row?.boq_header_pk != null,
        onClick: handleRowClick,
      },
      {
        key: 'boq-download',
        label: 'Download BOQ',
        icon: 'solar:download-minimalistic-broken',
        variant: 'soft-primary',
        visible: Boolean(boqItemsCan?.view),
        visibleWhen: (row) => row?.boq_header_pk != null,
        onClick: handleDownloadBoq,
      },
      {
        key: 'boq-item-create',
        label: 'Create BOQ',
        icon: 'solar:add-square-broken',
        variant: 'soft-success',
        visible: Boolean(boqMgmtCan?.create),
        visibleWhen: (row) => row?.boq_header_pk == null,
        onClick: handleAutoCreateBoq,
      },
      {
        key: 'edit',
        onClick: openEditModal,
      },
      {
        key: 'delete',
        onClick: openDeleteModal,
      },
      {
        key: 'history',
        onClick: openRecordHistory,
      },
    ],
    [
      boqItemsCan?.view,
      boqMgmtCan?.create,
      handleAutoCreateBoq,
      handleDownloadBoq,
      handleRowClick,
      openDeleteModal,
      openEditModal,
      openRecordHistory,
    ]
  );

  const headerActions = useMemo(
    () => (
      <div className="d-flex align-items-center gap-2 flex-wrap">
        {worksCan?.create && (
          <AppButton variant="primary" size="sm" onClick={openCreateModal}>
            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
            Add Work
          </AppButton>
        )}
        <BulkActionsDropdown
          can={worksCan}
          onUpload={bulkUploadModal.show}
          onHistory={bulkHistoryModal.show}
          disabled={!companyId}
        />
        <ExportButtons
          slug="project-works"
          companyId={companyId}
          reportApi={projectReportApi}
          filters={{
            project_code: projectCode,
            status: urlStatus || undefined,
            search: urlSearch || undefined,
          }}
          canExport={worksCan?.export}
          disabled={!companyId}
        />
        <ModelHistoryButton
          show={Boolean(worksCan?.auditViewModel)}
          onClick={modelHistoryModal.show}
        />
      </div>
    ),
    [
      worksCan,
      openCreateModal,
      bulkUploadModal.show,
      bulkHistoryModal.show,
      companyId,
      projectCode,
      urlStatus,
      urlSearch,
      modelHistoryModal.show,
    ]
  );

  const searchActions = useMemo(
    () => (
      <div className="d-flex align-items-center gap-2">
        <div style={{ minWidth: 180 }}>
          <GlobalDropdown
            type="erp_pm_project_work_status"
            utilsApi={projectWorkApi.getUtils}
            companyId={companyId}
            value={urlStatus}
            onChange={(val) => patchUrl({ status: val || '', page: '1' })}
            showLabel={false}
            placeholder="All statuses"
            isClearable={true}
          />
        </div>
        {activeFilterCount > 0 && (
          <AppButton variant="outline-secondary" size="sm" onClick={clearFilters}>
            <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
            Clear
            <Badge bg="primary" pill className="ms-1">
              {activeFilterCount}
            </Badge>
          </AppButton>
        )}
      </div>
    ),
    [companyId, urlStatus, activeFilterCount, clearFilters, patchUrl]
  );

  return (
    <div className="mt-3">
      <SmartTableSection
        title="Works"
        titleIcon="solar:clipboard-list-broken"
        data={works}
        columns={columns}
        actions={actions}
        can={worksCan}
        pagination={pagination}
        tableLoading={isLoading}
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
        searchPlaceholder="Search by Project Work name…"
        searchActions={searchActions}
        emptyText={
          activeFilterCount
            ? 'No works match the selected filters.'
            : 'No works have been added to this project yet.'
        }
        headerActions={headerActions}
        showSerial={true}
      />

      <ProjectWorkModal
        show={workModal.open}
        onHide={closeWorkModal}
        record={modalMode === 'edit' ? selectedWork : null}
        companyId={companyId}
        preselectedProject={projectCode}
        preselectedProjectName={projectName}
        onSubmit={handleSaveWork}
        submitting={submitting}
      />

      <ActionConfirmModal
        show={deleteModal.open}
        onHide={closeDeleteModal}
        onConfirm={handleDeleteConfirm}
        actionName="Delete"
        variant="danger"
        message={
          selectedWork?.project_work_name
            ? `Are you sure you want to permanently delete project work "${selectedWork.project_work_name}"?`
            : 'Are you sure you want to permanently delete this work item?'
        }
        submitting={deleting}
      />

      <HistoryViewModal
        show={modelHistoryModal.open}
        fetchData={projectWorkApi.getHistory}
        onHide={modelHistoryModal.hide}
        modelName="Project Work"
      />

      <RecordHistoryModal
        show={recordHistoryModal.open}
        fetchData={() => projectWorkApi.getHistory(selectedWork?.project_work_id)}
        onHide={closeRecordHistory}
        modelName={
          selectedWork?.project_work_name
            ? `Project Work: ${selectedWork.project_work_name}`
            : 'Project Work'
        }
      />

      <BulkUploadModal
        show={bulkUploadModal.open}
        onHide={bulkUploadModal.hide}
        api={projectWorkBulkApi}
        company={companyId}
        can={worksCan}
        title="Bulk Upload Works"
        templateParams={{ project_code: projectCode }}
        onCompleted={invalidateWorks}
      />

      <BulkJobHistoryModal
        show={bulkHistoryModal.open}
        onHide={bulkHistoryModal.hide}
        api={projectWorkBulkApi}
        company={companyId}
        title="Project Work Bulk Upload History"
      />
    </div>
  );
}
