'use client';

import { useCallback, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Badge } from 'react-bootstrap';
import {
  AppButton,
  CrudTabTable,
  GlobalDropdown,
  HistoryViewModal,
  IconifyIcon,
  ModelHistoryButton,
  openPdfPreview,
  showToast,
  useFeaturePermissions,
  useModal,
  useUrlFilter,
} from '@/core';
import ExportButtons from '@/components/ui/ExportButtons';
import { projectReportApi } from '../../../utils/projectReportApi';
import { boqApi } from '../../../boq-management/utils/boqApi';
import { projectWorkApi, projectWorkBulkApi } from '../../../project-works/utils/projectWorkApi';
import { useProjectWorksTableConfig } from '../../../project-works/hooks/useProjectWorksTableConfig';
import ProjectWorkModal from '../../../project-works/modals/ProjectWorkModal';
import { PROJECT_DETAIL_WORKS_TAB } from '../../config/module.config';

export default function WorksSection({
  projectRecord,
  projectCode,
  projectName,
  companyId,
  refreshTrigger = 0,
  onWorksMutated,
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();
  const modelHistoryModal = useModal();

  const { can: boqItemsCan } = useFeaturePermissions('boq-items', ['view']);
  const { can: boqMgmtCan } = useFeaturePermissions('boq-management', ['create']);
  const [creatingBoqId, setCreatingBoqId] = useState(null);

  const urlStatus = searchParams.get('status') || '';
  const urlSearch = searchParams.get('project_detail_works_search') || '';
  const activeFilterCount = [urlStatus, urlSearch].filter(Boolean).length;

  const clearFilters = useCallback(() => {
    patchUrl({}, ['status', 'project_detail_works_search', 'project_detail_works_page']);
  }, [patchUrl]);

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

  const parentRecord = useMemo(
    () => ({
      ...(projectRecord || {}),
      id: projectCode,
      company_id: companyId,
    }),
    [projectRecord, projectCode, companyId]
  );

  const extraFilters = useMemo(
    () => ({
      ...(urlStatus ? { status: urlStatus } : {}),
      ...(refreshTrigger > 0 ? { _refresh: refreshTrigger } : {}),
    }),
    [urlStatus, refreshTrigger]
  );

  const workModalProps = useMemo(
    () => ({
      companyId,
      preselectedProject: projectCode,
      preselectedProjectName: projectName,
    }),
    [companyId, projectCode, projectName]
  );

  const bulkUpload = useMemo(
    () => ({
      api: projectWorkBulkApi,
      title: 'Bulk Upload Works',
      historyTitle: 'Project Work Bulk Upload History',
      templateParams: { project_code: projectCode },
    }),
    [projectCode]
  );

  const rowActions = useCallback(
    (defaultActions) => [
      {
        key: 'boq-item-view',
        label: 'BOQ Items',
        icon: 'solar:document-text-broken',
        variant: 'info',
        hidden: (row) => !boqItemsCan?.view || row?.boq_header_pk == null,
        onClick: handleRowClick,
      },
      {
        key: 'boq-download',
        label: 'Download BOQ',
        icon: 'solar:download-minimalistic-broken',
        variant: 'primary',
        hidden: (row) => !boqItemsCan?.view || row?.boq_header_pk == null,
        onClick: handleDownloadBoq,
      },
      {
        key: 'boq-item-create',
        label: 'Create BOQ',
        icon: 'solar:add-square-broken',
        variant: 'success',
        hidden: (row) => !boqMgmtCan?.create || row?.boq_header_pk != null,
        onClick: handleAutoCreateBoq,
      },
      ...defaultActions,
    ],
    [boqItemsCan?.view, boqMgmtCan?.create, handleAutoCreateBoq, handleDownloadBoq, handleRowClick]
  );

  const tabConfig = useMemo(
    () => ({
      ...PROJECT_DETAIL_WORKS_TAB,
      emptyText: activeFilterCount
        ? 'No works match the selected filters.'
        : PROJECT_DETAIL_WORKS_TAB.emptyText,
    }),
    [activeFilterCount]
  );

  const extraFilterBar = (
    <div className="d-flex align-items-center gap-2 flex-wrap">
      <div style={{ minWidth: 180 }}>
        <GlobalDropdown
          type="erp_pm_project_work_status"
          utilsApi={projectWorkApi.getUtils}
          companyId={companyId}
          value={urlStatus}
          onChange={(val) =>
            patchUrl({ status: val || '', project_detail_works_page: '1' })
          }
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
  );

  return (
    <div className="mt-3">
      <CrudTabTable
        config={tabConfig}
        api={projectWorkApi}
        parentRecord={parentRecord}
        columns={columns}
        CreateModal={ProjectWorkModal}
        EditModal={ProjectWorkModal}
        createModalProps={workModalProps}
        editModalProps={workModalProps}
        bulkUpload={bulkUpload}
        filterParams={extraFilters}
        extraFilters={extraFilterBar}
        onRowClick={handleRowClick}
        headerActions={({ can }) => (
          <>
            <ExportButtons
              slug="project-works"
              companyId={companyId}
              reportApi={projectReportApi}
              filters={{
                project_code: projectCode,
                status: urlStatus || undefined,
                search: urlSearch || undefined,
              }}
              canExport={can?.export}
              disabled={!companyId}
            />
            <ModelHistoryButton
              show={Boolean(can?.auditViewModel)}
              onClick={modelHistoryModal.show}
            />
          </>
        )}
        rowActions={rowActions}
        onMutationSuccess={onWorksMutated}
        colProps={false}
        guideId="project.works"
      />

      <HistoryViewModal
        show={modelHistoryModal.open}
        fetchData={() => projectWorkApi.getHistory()}
        onHide={modelHistoryModal.hide}
        modelName="Project Work"
      />
    </div>
  );
}