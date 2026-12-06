'use client';

import { Suspense, useCallback, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CrudListPage, showToast, useCrudList, useFeaturePermissions } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import ExportButtons from '@/components/ui/ExportButtons';
import { openPdfPreview } from '@/utils/openPdfPreview';
import { projectReportApi } from '../utils/projectReportApi';
import { boqApi } from '../boq-management/utils/boqApi';
import { projectWorkApi, projectWorkBulkApi } from './utils/projectWorkApi';
import { PROJECT_WORKS_CONFIG } from './config/module.config';
import { useProjectWorksTableConfig } from './hooks/useProjectWorksTableConfig';
import ProjectWorkModal from './modals/ProjectWorkModal';

function ProjectWorksContent() {
  const router = useRouter();
  const crud = useCrudList(PROJECT_WORKS_CONFIG, projectWorkApi);
  const { columns } = useProjectWorksTableConfig();

  const { can: boqItemsCan } = useFeaturePermissions('boq-items', ['view']);
  const { can: boqMgmtCan } = useFeaturePermissions('boq-management', ['create']);
  const [creatingBoqId, setCreatingBoqId] = useState(null);

  const handleAutoCreateBoq = useCallback(
    async (row) => {
      if (creatingBoqId || !row?.project_work_id) return;
      setCreatingBoqId(row.project_work_id);
      try {
        const created = await boqApi.create({
          project: row.project_code,
          project_work: row.project_work_id,
          title: row.project_work_name,
        });
        showToast('BOQ Header created successfully.', 'success');
        router.push(
          `/project-management/boq-management/boq-items/${created.id}?company_id=${crud.company}`
        );
      } catch (err) {
        showToast(err?.message || 'Failed to create BOQ Header.', 'danger');
      } finally {
        setCreatingBoqId(null);
      }
    },
    [creatingBoqId, crud.company, router]
  );

  const handleOpenBoq = useCallback(
    (row) => {
      if (row?.boq_header_pk != null) {
        router.push(
          `/project-management/boq-management/boq-items/${row.boq_header_pk}?company_id=${crud.company}`
        );
      } else if (boqMgmtCan?.create) {
        handleAutoCreateBoq(row);
      }
    },
    [boqMgmtCan?.create, crud.company, handleAutoCreateBoq, router]
  );

  const handleDownloadBoq = useCallback((row) => {
    if (row?.boq_header_pk == null) return;
    openPdfPreview({
      path: '/api/project-management/reports/boq-receipt/pdf/',
      query: { boq_header_id: row.boq_header_pk },
    });
  }, []);

  const actions = useMemo(
    () => [
      {
        key: 'boq-item-view',
        label: 'BOQ Items',
        icon: 'solar:document-text-broken',
        variant: 'soft-info',
        visible: Boolean(boqItemsCan?.view),
        visibleWhen: (row) => row?.boq_header_pk != null,
        onClick: handleOpenBoq,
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
      { key: 'edit' },
      { key: 'delete' },
      { key: 'history' },
    ],
    [boqItemsCan?.view, boqMgmtCan?.create, handleAutoCreateBoq, handleDownloadBoq, handleOpenBoq]
  );

  const bulkUpload = useMemo(
    () => ({
      api: projectWorkBulkApi,
      title: 'Bulk Upload Project Works',
      historyTitle: 'Project Work Bulk Upload History',
    }),
    []
  );

  const editModalProps = useMemo(() => ({ companyId: crud.company }), [crud.company]);

  return (
    <CrudListPage
      config={PROJECT_WORKS_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      CreateModal={ProjectWorkModal}
      EditModal={ProjectWorkModal}
      editModalProps={editModalProps}
      createLabel="Add Work"
      bulkUpload={bulkUpload}
      titleIcon="solar:clipboard-list-broken"
      tableTitle="Project Works"
      onRowClick={handleOpenBoq}
      extraActions={
        <ExportButtons
          slug="project-works"
          companyId={crud.company}
          reportApi={projectReportApi}
          filters={{
            project_code: crud.filterValues?.project_code || undefined,
            parent_work: crud.filterValues?.parent_work || undefined,
            status: crud.filterValues?.status || undefined,
            search: crud.searchText || undefined,
          }}
          canExport={crud.can?.export}
          disabled={!crud.company}
        />
      }
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load Project Works.',
      }}
    />
  );
}

export default function ProjectWorksPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Project Management"
          title="Project Works"
          message="Loading project works..."
        />
      }
    >
      <ProjectWorksContent />
    </Suspense>
  );
}
